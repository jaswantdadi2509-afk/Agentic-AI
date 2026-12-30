import { GoogleGenAI } from '@google/genai';
import { config } from '../config/env.js';
import { getDB } from '../db/index.js';

const MODEL = 'gemini-2.5-flash';

function getClient() {
  if (!config.geminiApiKey || config.geminiApiKey === 'your_gemini_api_key_here') {
    return null;
  }
  return new GoogleGenAI({ apiKey: config.geminiApiKey });
}

function safeJsonParse(rawText) {
  if (!rawText || typeof rawText !== 'string') return null;
  const trimmed = rawText.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fenced) {
      try {
        return JSON.parse(fenced[1].trim());
      } catch {
        return null;
      }
    }
    return null;
  }
}

function extractShipmentIdFallback(text) {
  const match = text.match(/\b(SHP-\d{3,6})\b/i);
  return match ? match[1].toUpperCase() : null;
}

function extractDelayMinutesFallback(text) {
  const match = text.match(/(\d{1,3})\s*(?:min|mins|minute|minutes|m)\b/i);
  return match ? Number(match[1]) : 25;
}

function normalizeSeverity(value) {
  const v = String(value || '').toLowerCase();
  if (v === 'low' || v === 'medium' || v === 'high' || v === 'critical') return v;
  return 'medium';
}

function evaluateDispatchPolicy({ shipment, severity, delayMinutes }) {
  if (!shipment) {
    return {
      status: 'NEEDS_DISPATCHER_REVIEW',
      reason: 'Shipment ID was not found in the active fleet database; manual dispatcher lookup required.',
    };
  }

  if (shipment.status === 'delivered' || shipment.status === 'cancelled') {
    return {
      status: 'POLICY_REJECTED',
      reason: `Shipment ${shipment.shipmentId} is already "${shipment.status}" and has no active route to optimize.`,
    };
  }

  if (shipment.packageValue > 500) {
    return {
      status: 'NEEDS_DISPATCHER_REVIEW',
      reason: `Shipment ${shipment.shipmentId} cargo value ($${shipment.packageValue}) exceeds the $500 autonomous reroute limit.`,
    };
  }

  if (delayMinutes > 60) {
    return {
      status: 'NEEDS_DISPATCHER_REVIEW',
      reason: `Projected delay (${delayMinutes}m) exceeds the 60-minute autonomous SLA threshold.`,
    };
  }

  if (severity === 'critical') {
    return {
      status: 'NEEDS_DISPATCHER_REVIEW',
      reason: `Disruption severity is CRITICAL and requires dispatcher authorization before changing route.`,
    };
  }

  return {
    status: 'AUTO_REROUTED',
    reason: `Shipment ${shipment.shipmentId} ($${shipment.packageValue}, ${delayMinutes}m projected delay) is within autonomous policy guardrails (≤ $500 value, ≤ 60m delay). Approved for automatic dynamic reroute.`,
  };
}

function buildFallbackSteps({ extracted, shipment, policy }) {
  return [
    {
      step: 1,
      action: 'Parse Disruption Alert',
      detail: `Classified "${extracted.disruptionType}" (${extracted.severity} severity, ~${extracted.delayMinutes}m impact).${
        extracted.shipmentId ? ` Matched reference ${extracted.shipmentId}.` : ' No shipment ID detected.'
      }`,
      status: 'completed',
    },
    {
      step: 2,
      action: 'Check Fleet & SLA Policy',
      detail: shipment
        ? `Retrieved ${shipment.shipmentId} (${shipment.cargoName}, $${shipment.packageValue}, ${shipment.origin} → ${shipment.destination}, status: ${shipment.status}). Verdict: ${policy.status}. ${policy.reason}`
        : `Queried Shipments database${extracted.shipmentId ? ` for ${extracted.shipmentId}` : ''} — no record found. Verdict: ${policy.status}.`,
      status: policy.status === 'NEEDS_DISPATCHER_REVIEW' ? 'needs_review' : 'completed',
    },
    {
      step: 3,
      action: 'Plan Reroute & Notify Customer',
      detail:
        policy.status === 'AUTO_REROUTED'
          ? 'Computed bypass corridor, updated shipment status to rerouted, and drafted live ETA customer alert.'
          : policy.status === 'POLICY_REJECTED'
          ? 'Skipped route optimization and drafted closure/policy notice.'
          : 'Held route change and queued optimal contingency plan for dispatcher HITL approval.',
      status: policy.status === 'NEEDS_DISPATCHER_REVIEW' ? 'needs_review' : 'completed',
    },
  ];
}

function buildFallbackResult({ extracted, shipment, policy }) {
  const name = shipment?.customerName || 'Valued Customer';
  const ref = shipment ? `${shipment.shipmentId} (${shipment.cargoName})` : 'your delivery';
  const savedMinutes = policy.status === 'AUTO_REROUTED' ? Math.max(8, Math.round(extracted.delayMinutes * 0.55)) : 0;
  const cost = policy.status === 'AUTO_REROUTED' ? 14.5 : policy.status === 'NEEDS_DISPATCHER_REVIEW' ? 42.0 : 0;

  let reroutePlan = 'No route change required.';
  let finalMessage = '';

  if (policy.status === 'AUTO_REROUTED') {
    reroutePlan = `Reroute driver ${shipment.driverName} via express arterial bypass from ${shipment.origin} toward ${shipment.destination}, avoiding the disruption zone to recover ~${savedMinutes} mins.`;
    finalMessage = `Hi ${name},\n\nWe detected a ${extracted.disruptionType.replace(/_/g, ' ')} affecting ${ref}. To protect your delivery window, RoutePulse AI has automatically assigned an alternate bypass route for driver ${shipment.driverName}, saving an estimated ${savedMinutes} minutes.\n\nYou will receive another alert once the shipment arrives at ${shipment.destination}.\n\nBest regards,\nRoutePulse AI Dispatch`;
  } else if (policy.status === 'POLICY_REJECTED') {
    reroutePlan = `Optimization skipped — shipment is already ${shipment?.status}.`;
    finalMessage = `Hi ${name},\n\nWe received a route disruption alert referencing ${ref}. After checking our live fleet records, no reroute is needed because ${policy.reason.charAt(0).toLowerCase()}${policy.reason.slice(1)}\n\nPlease contact support if you still need assistance with this order.\n\nBest regards,\nRoutePulse AI Dispatch`;
  } else {
    reroutePlan = `Proposed contingency: stage backup courier at ${shipment?.origin || 'nearest depot'} and evaluate priority highway bypass pending dispatcher approval.`;
    finalMessage = `Hi ${name},\n\nWe are actively monitoring a disruption affecting ${ref}. Because this shipment requires priority oversight, our operations dispatcher is reviewing the fastest recovery route right now.\n\nWe will share your confirmed updated ETA shortly.\n\nBest regards,\nRoutePulse AI Dispatch`;
  }

  return {
    reroutePlan,
    etaDeltaMinutes: policy.status === 'AUTO_REROUTED' ? -savedMinutes : 0,
    estimatedCostUsd: cost,
    steps: buildFallbackSteps({ extracted, shipment, policy }),
    finalMessage,
  };
}

/**
 * 3-step RoutePulse AI autonomous disruption optimizer.
 */
export async function runDisruptionOptimizer(disruptionText) {
  const ai = getClient();
  const db = getDB();

  // Step 1 — Parse Disruption Alert (Gemini Call 1)
  let extracted = {
    disruptionType: 'traffic_gridlock',
    severity: 'medium',
    shipmentId: extractShipmentIdFallback(disruptionText),
    delayMinutes: extractDelayMinutesFallback(disruptionText),
    summary: disruptionText.slice(0, 140),
  };

  if (ai) {
    try {
      const step1Prompt = `You are RoutePulse AI, a last-mile delivery disruption triage agent. Parse the disruption alert below and return ONLY valid JSON:
{
  "disruptionType": "string (e.g. traffic_gridlock, vehicle_breakdown, severe_weather, road_closure, cold_chain_risk, missing_shipment)",
  "severity": "low" | "medium" | "high" | "critical",
  "shipmentId": "string matching SHP-XXX or null if not mentioned",
  "delayMinutes": integer estimated delay in minutes (e.g. 25),
  "summary": "concise 1-sentence summary"
}

Disruption Alert:
"""${disruptionText}"""`;

      const res = await ai.models.generateContent({
        model: MODEL,
        contents: step1Prompt,
        config: { responseMimeType: 'application/json', temperature: 0.1 },
      });

      const parsed = safeJsonParse(res.text);
      if (parsed && typeof parsed === 'object') {
        extracted = {
          disruptionType:
            typeof parsed.disruptionType === 'string' && parsed.disruptionType.trim()
              ? parsed.disruptionType.trim()
              : extracted.disruptionType,
          severity: normalizeSeverity(parsed.severity),
          shipmentId:
            typeof parsed.shipmentId === 'string' &&
            parsed.shipmentId.trim() &&
            parsed.shipmentId.toLowerCase() !== 'null'
              ? parsed.shipmentId.trim().toUpperCase()
              : extractShipmentIdFallback(disruptionText),
          delayMinutes: Number.isFinite(Number(parsed.delayMinutes))
            ? Math.max(0, Math.round(Number(parsed.delayMinutes)))
            : extracted.delayMinutes,
          summary:
            typeof parsed.summary === 'string' && parsed.summary.trim()
              ? parsed.summary.trim()
              : extracted.summary,
        };
      }
    } catch (err) {
      console.warn('[RoutePulse Step 1 Fallback]', err.message);
    }
  }

  // Step 2 — Check Fleet DB & Apply Deterministic SLA/Cost Policy
  const shipment = extracted.shipmentId
    ? await db.shipments.findByShipmentId(extracted.shipmentId)
    : null;
  const policy = evaluateDispatchPolicy({
    shipment,
    severity: extracted.severity,
    delayMinutes: extracted.delayMinutes,
  });

  // Autonomous action: update shipment status in DB when auto-rerouted
  if (policy.status === 'AUTO_REROUTED' && shipment) {
    await db.shipments.updateStatus(shipment.shipmentId, 'rerouted');
  }

  // Step 3 — Generate Reroute Plan, Steps Trace & Customer Notification (Gemini Call 2)
  const fallback = buildFallbackResult({ extracted, shipment, policy });
  let reroutePlan = fallback.reroutePlan;
  let etaDeltaMinutes = fallback.etaDeltaMinutes;
  let estimatedCostUsd = fallback.estimatedCostUsd;
  let steps = fallback.steps;
  let finalMessage = fallback.finalMessage;

  if (ai) {
    try {
      const step3Prompt = `You are RoutePulse AI, an autonomous last-mile logistics disruption optimizer.
Based on the disruption alert, fleet shipment record, and deterministic policy verdict, return ONLY valid JSON:
{
  "reroutePlan": "concise 1-2 sentence concrete routing action or contingency plan",
  "etaDeltaMinutes": integer (negative number means minutes saved, e.g. -14; 0 if no reroute),
  "estimatedCostUsd": number (estimated reroute cost in USD, e.g. 16.50),
  "finalMessage": "empathetic, concise customer ETA update email (plain text with line breaks, no markdown fences)",
  "steps": [
    { "step": 1, "action": "Parse Disruption Alert", "detail": "concise factual extraction summary", "status": "completed" },
    { "step": 2, "action": "Check Fleet & SLA Policy", "detail": "concise factual DB + policy verdict summary", "status": "completed" },
    { "step": 3, "action": "Plan Reroute & Notify Customer", "detail": "concise factual routing & notification summary", "status": "completed" }
  ]
}

Rules:
- Stay strictly consistent with Policy Verdict (${policy.status}).
- If status is NEEDS_DISPATCHER_REVIEW, mark step 2 and/or 3 status as "needs_review" and do NOT promise the route has already changed.
- Address the customer by name when shipment record is present.

Disruption Alert:
"""${disruptionText}"""

Extracted:
${JSON.stringify(extracted, null, 2)}

Shipment Record:
${shipment ? JSON.stringify(shipment, null, 2) : 'NOT FOUND'}

Policy Verdict:
${JSON.stringify(policy, null, 2)}`;

      const res = await ai.models.generateContent({
        model: MODEL,
        contents: step3Prompt,
        config: { responseMimeType: 'application/json', temperature: 0.3 },
      });

      const parsed = safeJsonParse(res.text);
      if (parsed && typeof parsed === 'object') {
        if (typeof parsed.reroutePlan === 'string' && parsed.reroutePlan.trim()) {
          reroutePlan = parsed.reroutePlan.trim();
        }
        if (Number.isFinite(Number(parsed.etaDeltaMinutes))) {
          etaDeltaMinutes = Math.round(Number(parsed.etaDeltaMinutes));
        }
        if (Number.isFinite(Number(parsed.estimatedCostUsd))) {
          estimatedCostUsd = Math.max(0, Number(Number(parsed.estimatedCostUsd).toFixed(2)));
        }
        if (typeof parsed.finalMessage === 'string' && parsed.finalMessage.trim()) {
          finalMessage = parsed.finalMessage.trim();
        }
        if (Array.isArray(parsed.steps) && parsed.steps.length === 3) {
          const valid = parsed.steps.every(
            (s) =>
              s &&
              typeof s.step === 'number' &&
              typeof s.action === 'string' &&
              typeof s.detail === 'string' &&
              typeof s.status === 'string'
          );
          if (valid) steps = parsed.steps;
        }
      }
    } catch (err) {
      console.warn('[RoutePulse Step 3 Fallback]', err.message);
    }
  }

  return {
    shipmentId: shipment ? shipment.shipmentId : extracted.shipmentId || null,
    disruptionType: extracted.disruptionType,
    severity: extracted.severity,
    delayMinutes: extracted.delayMinutes,
    status: policy.status,
    reroutePlan,
    etaDeltaMinutes,
    estimatedCostUsd,
    steps,
    finalMessage,
  };
}
