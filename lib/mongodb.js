import { MongoClient } from "mongodb"

const uri = "mongodb+srv://aayush_19:aayush_19@cluster0.oop4kl3.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0"
const dbName = process.env.MONGODB_DB || "appointments_db"
// pass - 7KUdELOxQegepJa3
// username - shubhamsengar2303_db_user

if (!uri) {
  console.warn("[mongodb] MONGODB_URI is not set. API routes depending on DB will fail.")
}

let client
let clientPromise

if (!global._mongoClientPromise) {
  client = new MongoClient(uri || "")
  global._mongoClientPromise = client.connect().catch((e) => {
    console.error("[mongodb] Connection error:", e.message)
    throw e
  })
}
clientPromise = global._mongoClientPromise

export async function getDb() {
  const c = await clientPromise
  return c.db(dbName)
}
