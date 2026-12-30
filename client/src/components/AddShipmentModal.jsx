import { useState } from 'react';
import { Loader2, MapPin, Plus, X } from 'lucide-react';
import api from '../api/client';

const QUICK_LOCATIONS = [
  { label: 'Ferry Building', lat: 37.7955, lng: -122.3937 },
  { label: 'Mission District', lat: 37.7599, lng: -122.4148 },
  { label: 'Golden Gate Park', lat: 37.7694, lng: -122.4862 },
  { label: 'Fisherman Wharf', lat: 37.808, lng: -122.4177 },
];

export default function AddShipmentModal({ isOpen, onClose, onCreated }) {
  const [form, setForm] = useState({
    shipmentId: '',
    customerName: '',
    cargoName: '',
    packageValue: '150',
    origin: 'Central Depot',
    destination: '',
    lat: '37.7850',
    lng: '-122.4094',
    driverName: '',
    status: 'in_transit',
    slaMinutes: '30',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const payload = {
        ...form,
        shipmentId: form.shipmentId.trim() || undefined,
        packageValue: Number(form.packageValue),
        lat: Number(form.lat),
        lng: Number(form.lng),
        slaMinutes: Number(form.slaMinutes),
      };
      const { data } = await api.post('/shipments', payload);
      onCreated(data);
      setForm({
        shipmentId: '',
        customerName: '',
        cargoName: '',
        packageValue: '150',
        origin: 'Central Depot',
        destination: '',
        lat: '37.7850',
        lng: '-122.4094',
        driverName: '',
        status: 'in_transit',
        slaMinutes: '30',
      });
      onClose();
    } catch (err) {
      const apiErr = err.response?.data;
      if (apiErr?.details) {
        const firstMsg = Object.values(apiErr.details).flat()[0];
        setError(firstMsg || apiErr.error);
      } else {
        setError(apiErr?.error || 'Could not add shipment.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm">
      <div className="card-surface w-full max-w-lg overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Plus className="h-4 w-4 text-cyan-500" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Add New Delivery Stop
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-500 transition hover:bg-slate-200 hover:text-slate-800 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          {error && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-600 dark:text-rose-300">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                Shipment ID (optional)
              </label>
              <input
                className="input-field font-mono"
                placeholder="SHP-206"
                value={form.shipmentId}
                onChange={(e) => setForm({ ...form, shipmentId: e.target.value })}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                Driver Name *
              </label>
              <input
                required
                className="input-field"
                placeholder="Sofia L."
                value={form.driverName}
                onChange={(e) => setForm({ ...form, driverName: e.target.value })}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                Customer Name *
              </label>
              <input
                required
                className="input-field"
                placeholder="Acme Health"
                value={form.customerName}
                onChange={(e) => setForm({ ...form, customerName: e.target.value })}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                Cargo Description *
              </label>
              <input
                required
                className="input-field"
                placeholder="Surgical Supplies"
                value={form.cargoName}
                onChange={(e) => setForm({ ...form, cargoName: e.target.value })}
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
              Destination Address / Hub *
            </label>
            <input
              required
              className="input-field"
              placeholder="Ferry Building Pier 1"
              value={form.destination}
              onChange={(e) => setForm({ ...form, destination: e.target.value })}
            />
          </div>

          <div>
            <div className="mb-1.5 flex items-center gap-1 text-[11px] font-medium text-slate-500">
              <MapPin className="h-3 w-3 text-cyan-500" />
              Quick SF coordinates:
            </div>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_LOCATIONS.map((loc) => (
                <button
                  key={loc.label}
                  type="button"
                  onClick={() =>
                    setForm({
                      ...form,
                      destination: form.destination || loc.label,
                      lat: String(loc.lat),
                      lng: String(loc.lng),
                    })
                  }
                  className="rounded-lg border border-slate-200 bg-slate-100 px-2 py-1 text-[11px] font-medium text-slate-700 hover:border-cyan-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                >
                  {loc.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                Lat *
              </label>
              <input
                required
                type="number"
                step="any"
                className="input-field font-mono text-xs"
                value={form.lat}
                onChange={(e) => setForm({ ...form, lat: e.target.value })}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                Lng *
              </label>
              <input
                required
                type="number"
                step="any"
                className="input-field font-mono text-xs"
                value={form.lng}
                onChange={(e) => setForm({ ...form, lng: e.target.value })}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                Value ($)
              </label>
              <input
                required
                type="number"
                min="0"
                className="input-field font-mono text-xs"
                value={form.packageValue}
                onChange={(e) => setForm({ ...form, packageValue: e.target.value })}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                SLA (min)
              </label>
              <input
                required
                type="number"
                min="0"
                className="input-field font-mono text-xs"
                value={form.slaMinutes}
                onChange={(e) => setForm({ ...form, slaMinutes: e.target.value })}
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary text-xs">
              Cancel
            </button>
            <button type="submit" disabled={loading} className="btn-primary text-xs">
              {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Add Shipment
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
