import mongoose from 'mongoose';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const dbStatus = {
  isMongo: false,
  uri: '',
  storageType: 'file-persistent', // 'mongodb' or 'file-persistent'
};

export const connectDB = async () => {
  const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/customer_balance_db';

  try {
    console.log(`[DB] Checking connection to MongoDB at: ${mongoUri}...`);
    await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 2000,
    });
    dbStatus.isMongo = true;
    dbStatus.storageType = 'mongodb';
    dbStatus.uri = mongoUri;
    console.log('[DB] Connected to MongoDB database successfully!');
    return true;
  } catch (err) {
    console.warn(`[DB] MongoDB not reachable at ${mongoUri} (${err.message}).`);
    console.log('[DB] Seamlessly activating persistent JSON File Storage Engine (Data saved in server/src/data/)');
    dbStatus.isMongo = false;
    dbStatus.storageType = 'file-persistent';
    return false;
  }
};

export default connectDB;
