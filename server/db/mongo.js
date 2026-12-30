import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, default: 'dispatcher' },
  },
  { timestamps: { createdAt: 'createdAt', updatedAt: false } }
);

const shipmentSchema = new mongoose.Schema(
  {
    shipmentId: { type: String, required: true, unique: true, uppercase: true, trim: true },
    customerName: { type: String, required: true },
    cargoName: { type: String, required: true },
    packageValue: { type: Number, required: true },
    origin: { type: String, required: true, default: 'Central Depot' },
    destination: { type: String, required: true },
    lat: { type: Number, required: true, default: 37.7749 },
    lng: { type: Number, required: true, default: -122.4194 },
    driverName: { type: String, required: true },
    status: {
      type: String,
      enum: ['in_transit', 'delayed', 'rerouted', 'delivered', 'cancelled'],
      required: true,
      default: 'in_transit',
    },
    slaMinutes: { type: Number, required: true, default: 30 },
  },
  { timestamps: { createdAt: 'createdAt', updatedAt: false } }
);

const optimizationRunSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    scenarioType: { type: String, required: true },
    summary: { type: String, required: true },
    timeSavedMinutes: { type: Number, default: 0 },
    fuelSavedPercent: { type: Number, default: 0 },
    aiTraceJson: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: { createdAt: 'createdAt', updatedAt: false } }
);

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
    role: doc.role || 'dispatcher',
    createdAt: doc.createdAt,
  };
}

function mapShipment(doc) {
  if (!doc) return null;
  return {
    id: doc._id.toString(),
    shipmentId: doc.shipmentId,
    customerName: doc.customerName,
    cargoName: doc.cargoName,
    packageValue: Number(doc.packageValue),
    origin: doc.origin,
    destination: doc.destination,
    lat: Number(doc.lat),
    lng: Number(doc.lng),
    driverName: doc.driverName,
    status: doc.status,
    slaMinutes: Number(doc.slaMinutes),
    createdAt: doc.createdAt,
  };
}

function mapOptimizationRun(doc) {
  if (!doc) return null;
  const trace = doc.aiTraceJson && typeof doc.aiTraceJson === 'object' ? doc.aiTraceJson : {};
  return {
    id: doc._id.toString(),
    userId: doc.userId.toString(),
    scenarioType: doc.scenarioType,
    summary: doc.summary,
    executiveSummary: trace.executiveSummary || doc.summary,
    timeSavedMinutes: Number(doc.timeSavedMinutes ?? trace.timeSavedMinutes ?? 0),
    fuelSavedPercent: Number(doc.fuelSavedPercent ?? trace.fuelSavedPercent ?? 0),
    riskLevel: trace.riskLevel || 'Medium',
    optimizedOrder: Array.isArray(trace.optimizedOrder) ? trace.optimizedOrder : [],
    reroutedDrivers: Array.isArray(trace.reroutedDrivers) ? trace.reroutedDrivers : [],
    agentSteps: Array.isArray(trace.agentSteps) ? trace.agentSteps : [],
    incidentDetails: trace.incidentDetails || '',
    aiTraceJson: trace,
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
        return mapUser(await UserModel.findOne({ email: email.toLowerCase() }).lean());
      },
      async findById(id) {
        if (!mongoose.isValidObjectId(id)) return null;
        return mapUser(await UserModel.findById(id).lean());
      },
      async create({ name, email, passwordHash, role = 'dispatcher' }) {
        const doc = await UserModel.create({ name, email: email.toLowerCase(), passwordHash, role });
        return mapUser(doc.toObject());
      },
    },
    shipments: {
      async findAll() {
        const docs = await ShipmentModel.find().sort({ createdAt: 1, shipmentId: 1 }).lean();
        return docs.map(mapShipment);
      },
      async findByIdentifier(identifier) {
        if (!identifier) return null;
        if (mongoose.isValidObjectId(identifier)) {
          return mapShipment(await ShipmentModel.findById(identifier).lean());
        }
        return mapShipment(await ShipmentModel.findOne({ shipmentId: identifier.toUpperCase() }).lean());
      },
      async create(payload) {
        const doc = await ShipmentModel.create({
          ...payload,
          shipmentId: payload.shipmentId.toUpperCase(),
        });
        return mapShipment(doc.toObject());
      },
      async update(identifier, updates) {
        const filter = mongoose.isValidObjectId(identifier)
          ? { _id: identifier }
          : { shipmentId: identifier.toUpperCase() };
        const doc = await ShipmentModel.findOneAndUpdate(filter, { $set: updates }, { new: true }).lean();
        return mapShipment(doc);
      },
      async upsertSeed(list) {
        for (const s of list) {
          await ShipmentModel.updateOne(
            { shipmentId: s.shipmentId.toUpperCase() },
            { $set: { ...s, shipmentId: s.shipmentId.toUpperCase() } },
            { upsert: true }
          );
        }
      },
    },
    optimizationRuns: {
      async create(payload) {
        const doc = await OptimizationRunModel.create(payload);
        return mapOptimizationRun(doc.toObject());
      },
      async findByUser(userId) {
        if (!mongoose.isValidObjectId(userId)) return [];
        const docs = await OptimizationRunModel.find({ userId }).sort({ createdAt: -1 }).lean();
        return docs.map(mapOptimizationRun);
      },
    },
  };
}
