import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
  },
  { timestamps: { createdAt: 'createdAt', updatedAt: false } }
);

const shipmentSchema = new mongoose.Schema({
  shipmentId: { type: String, required: true, unique: true, uppercase: true, trim: true },
  customerName: { type: String, required: true },
  cargoName: { type: String, required: true },
  packageValue: { type: Number, required: true },
  origin: { type: String, required: true },
  destination: { type: String, required: true },
  driverName: { type: String, required: true },
  status: {
    type: String,
    enum: ['in_transit', 'delayed', 'rerouted', 'delivered', 'cancelled'],
    required: true,
  },
  slaMinutes: { type: Number, required: true, default: 0 },
});

const stepSchema = new mongoose.Schema(
  {
    step: { type: Number, required: true },
    action: { type: String, required: true },
    detail: { type: String, required: true },
    status: { type: String, required: true },
  },
  { _id: false }
);

const optimizationRunSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    disruptionText: { type: String, required: true },
    shipmentId: { type: String, default: null },
    disruptionType: { type: String, required: true },
    severity: { type: String, enum: ['low', 'medium', 'high', 'critical'], required: true },
    delayMinutes: { type: Number, required: true, default: 0 },
    status: {
      type: String,
      enum: [
        'AUTO_REROUTED',
        'POLICY_REJECTED',
        'NEEDS_DISPATCHER_REVIEW',
        'DISPATCHER_APPROVED',
        'DISPATCHER_REJECTED',
      ],
      required: true,
    },
    reroutePlan: { type: String, default: '' },
    etaDeltaMinutes: { type: Number, default: 0 },
    estimatedCostUsd: { type: Number, default: 0 },
    steps: { type: [stepSchema], default: [] },
    finalMessage: { type: String, required: true },
  },
  { timestamps: { createdAt: 'createdAt', updatedAt: false } }
);

optimizationRunSchema.index({ userId: 1, createdAt: -1 });

const UserModel = mongoose.models.User || mongoose.model('User', userSchema);
const ShipmentModel = mongoose.models.Shipment || mongoose.model('Shipment', shipmentSchema);
const OptimizationRunModel =
  mongoose.models.OptimizationRun || mongoose.model('OptimizationRun', optimizationRunSchema);

function mapUser(doc) {
  if (!doc) return null;
  return {
    id: doc._id.toString(),
    name: doc.name,
    email: doc.email,
    passwordHash: doc.passwordHash,
    createdAt: doc.createdAt,
  };
}

function mapShipment(doc) {
  if (!doc) return null;
  return {
    shipmentId: doc.shipmentId,
    customerName: doc.customerName,
    cargoName: doc.cargoName,
    packageValue: Number(doc.packageValue),
    origin: doc.origin,
    destination: doc.destination,
    driverName: doc.driverName,
    status: doc.status,
    slaMinutes: Number(doc.slaMinutes),
  };
}

function mapRun(doc) {
  if (!doc) return null;
  return {
    id: doc._id.toString(),
    userId: doc.userId.toString(),
    disruptionText: doc.disruptionText,
    shipmentId: doc.shipmentId,
    disruptionType: doc.disruptionType,
    severity: doc.severity,
    delayMinutes: Number(doc.delayMinutes),
    status: doc.status,
    reroutePlan: doc.reroutePlan,
    etaDeltaMinutes: Number(doc.etaDeltaMinutes),
    estimatedCostUsd: Number(doc.estimatedCostUsd),
    steps: Array.isArray(doc.steps) ? doc.steps : [],
    finalMessage: doc.finalMessage,
    createdAt: doc.createdAt,
  };
}

export function createMongoAdapter(connectionString) {
  return {
    type: 'mongodb',

    async connect() {
      await mongoose.connect(connectionString);
    },

    async close() {
      await mongoose.disconnect();
    },

    users: {
      async findByEmail(email) {
        const doc = await UserModel.findOne({ email: email.toLowerCase() }).lean();
        return mapUser(doc);
      },
      async findById(id) {
        if (!mongoose.isValidObjectId(id)) return null;
        const doc = await UserModel.findById(id).lean();
        return mapUser(doc);
      },
      async create({ name, email, passwordHash }) {
        const doc = await UserModel.create({
          name,
          email: email.toLowerCase(),
          passwordHash,
        });
        return mapUser(doc.toObject());
      },
    },

    shipments: {
      async findAll() {
        const docs = await ShipmentModel.find().sort({ shipmentId: 1 }).lean();
        return docs.map(mapShipment);
      },
      async findByShipmentId(shipmentId) {
        if (!shipmentId) return null;
        const doc = await ShipmentModel.findOne({ shipmentId: shipmentId.toUpperCase() }).lean();
        return mapShipment(doc);
      },
      async updateStatus(shipmentId, status) {
        if (!shipmentId) return null;
        const doc = await ShipmentModel.findOneAndUpdate(
          { shipmentId: shipmentId.toUpperCase() },
          { $set: { status } },
          { new: true }
        ).lean();
        return mapShipment(doc);
      },
      async upsertSeed(list) {
        for (const s of list) {
          await ShipmentModel.updateOne(
            { shipmentId: s.shipmentId.toUpperCase() },
            {
              $set: {
                shipmentId: s.shipmentId.toUpperCase(),
                customerName: s.customerName,
                cargoName: s.cargoName,
                packageValue: s.packageValue,
                origin: s.origin,
                destination: s.destination,
                driverName: s.driverName,
                status: s.status,
                slaMinutes: s.slaMinutes,
              },
            },
            { upsert: true }
          );
        }
      },
    },

    optimizationRuns: {
      async create(payload) {
        const doc = await OptimizationRunModel.create({
          userId: payload.userId,
          disruptionText: payload.disruptionText,
          shipmentId: payload.shipmentId || null,
          disruptionType: payload.disruptionType,
          severity: payload.severity,
          delayMinutes: payload.delayMinutes || 0,
          status: payload.status,
          reroutePlan: payload.reroutePlan || '',
          etaDeltaMinutes: payload.etaDeltaMinutes || 0,
          estimatedCostUsd: payload.estimatedCostUsd || 0,
          steps: payload.steps || [],
          finalMessage: payload.finalMessage,
        });
        return mapRun(doc.toObject());
      },
      async findByIdForUser(id, userId) {
        if (!mongoose.isValidObjectId(id) || !mongoose.isValidObjectId(userId)) return null;
        const doc = await OptimizationRunModel.findOne({ _id: id, userId }).lean();
        return mapRun(doc);
      },
      async updateStatus(id, userId, status) {
        if (!mongoose.isValidObjectId(id) || !mongoose.isValidObjectId(userId)) return null;
        const doc = await OptimizationRunModel.findOneAndUpdate(
          { _id: id, userId },
          { $set: { status } },
          { new: true }
        ).lean();
        return mapRun(doc);
      },
      async findByUser(userId) {
        if (!mongoose.isValidObjectId(userId)) return [];
        const docs = await OptimizationRunModel.find({ userId }).sort({ createdAt: -1 }).lean();
        return docs.map(mapRun);
      },
    },
  };
}
