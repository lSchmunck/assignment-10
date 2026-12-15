import "dotenv/config";
import express from "express";
import { MongoMemoryServer } from "mongodb-memory-server-core";
import mongoose from "mongoose";
import { mkdir } from "node:fs/promises";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const app = express();
const port = Number(process.env.PORT) || 3000;
const currentDirectory = path.dirname(fileURLToPath(import.meta.url));

const menuSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80, unique: true },
    description: { type: String, required: true, trim: true, maxlength: 500 },
    price: { type: Number, required: true, min: 0 },
    image: {
      type: String,
      required: true,
      trim: true,
      validate: {
        validator: (value) => {
          try {
            return ["http:", "https:"].includes(new URL(value).protocol);
          } catch {
            return false;
          }
        },
        message: "Image must be a valid HTTP or HTTPS URL."
      }
    }
  },
  { timestamps: true }
);

const eventSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    location: { type: String, required: true, trim: true, maxlength: 200 },
    date: { type: Date, required: true },
    time: {
      type: String,
      required: true,
      match: [/^([01]\d|2[0-3]):[0-5]\d$/, "Time must use 24-hour HH:MM format."]
    }
  },
  { timestamps: true }
);

const MenuItem = mongoose.model("MenuItem", menuSchema);
const Event = mongoose.model("Event", eventSchema);

app.use(express.json({ limit: "20kb" }));
app.use(express.static(path.join(currentDirectory, "public")));

app.get("/api/v1/menu", async (_request, response) => {
  const items = await MenuItem.find().sort({ name: 1 }).lean();
  response.json(items);
});

app.get("/api/v1/menu/:id", async (request, response) => {
  const item = await MenuItem.findById(request.params.id).lean();
  if (!item) {
    return response.status(404).json({ error: "Menu item not found." });
  }
  response.json(item);
});

app.post("/api/v1/menu", async (request, response) => {
  const item = await MenuItem.create({
    name: request.body.name,
    description: request.body.description,
    price: request.body.price,
    image: request.body.image
  });
  response.status(201).json(item);
});

app.get("/api/v1/events", async (_request, response) => {
  const events = await Event.find().sort({ date: 1, time: 1 }).lean();
  response.json(events);
});

app.get("/api/v1/events/:id", async (request, response) => {
  const event = await Event.findById(request.params.id).lean();
  if (!event) {
    return response.status(404).json({ error: "Event not found." });
  }
  response.json(event);
});

app.post("/api/v1/events", async (request, response) => {
  const event = await Event.create({
    name: request.body.name,
    location: request.body.location,
    date: request.body.date,
    time: request.body.time
  });
  response.status(201).json(event);
});

app.get("/event/:eventId", (_request, response) => {
  response.sendFile("event.html", { root: path.join(currentDirectory, "public") });
});

app.get("/admin", (_request, response) => {
  response.sendFile("admin.html", { root: path.join(currentDirectory, "public") });
});

app.use("/api", (error, _request, response, _next) => {
  if (error instanceof mongoose.Error.ValidationError) {
    return response.status(400).json({ error: error.message });
  }
  if (error instanceof mongoose.Error.CastError) {
    return response.status(400).json({ error: "The supplied id is not valid." });
  }
  if (error.code === 11000) {
    return response.status(409).json({ error: "A menu item with that name already exists." });
  }
  if (error instanceof SyntaxError && "body" in error) {
    return response.status(400).json({ error: "Request body must be valid JSON." });
  }
  console.error(error);
  response.status(500).json({ error: "The request could not be completed." });
});

app.use((error, _request, response, _next) => {
  console.error(error);
  response.status(500).send("The page could not be loaded.");
});

const starterMenu = [
  {
    name: "Turkey Cheddar Melt",
    description: "Turkey, cheddar, and tomato grilled on sourdough bread.",
    price: 11,
    image: "https://images.unsplash.com/photo-1528735602780-2552fd46c7af?auto=format&fit=crop&w=900&q=85"
  },
  {
    name: "Smoky Brisket Melt",
    description: "Slow-smoked brisket, sharp cheddar, pickled onion, and barbecue sauce.",
    price: 14,
    image: "https://images.unsplash.com/photo-1553909489-cd47e0907980?auto=format&fit=crop&w=900&q=85"
  },
  {
    name: "Chicken Pesto Sandwich",
    description: "Grilled chicken, mozzarella, tomato, and pesto on toasted bread.",
    price: 13,
    image: "https://images.unsplash.com/photo-1539252554453-80ab65ce3586?auto=format&fit=crop&w=900&q=85"
  },
  {
    name: "Ham and Swiss Melt",
    description: "Ham and Swiss cheese with honey mustard on grilled bread.",
    price: 10,
    image: "https://images.unsplash.com/photo-1521390188846-e2a3a97453a0?auto=format&fit=crop&w=900&q=85"
  },
  {
    name: "Veggie Melt",
    description: "Roasted vegetables and melted provolone on toasted sourdough.",
    price: 10,
    image: "https://images.unsplash.com/photo-1550507992-eb63ffee0847?auto=format&fit=crop&w=900&q=85"
  }
];

const starterEvents = [
  { name: "Downtown Lunch Rally", location: "Main Street Plaza", date: "2027-01-08", time: "11:30" },
  { name: "Riverfront Food Fest", location: "Riverside Park", date: "2027-01-15", time: "16:00" },
  { name: "Saturday Market", location: "Old Town Market Square", date: "2027-01-23", time: "09:00" },
  { name: "Sunset Sounds", location: "Harbor Lawn", date: "2027-02-05", time: "17:30" },
  { name: "Neighborhood Block Party", location: "Cedar Avenue", date: "2027-02-13", time: "12:00" }
];

async function seedStarterData() {
  for (const item of starterMenu) {
    await MenuItem.updateOne({ name: item.name }, { $setOnInsert: item }, { upsert: true });
  }

  for (const event of starterEvents) {
    await Event.updateOne(
      { name: event.name, date: new Date(event.date) },
      { $setOnInsert: event },
      { upsert: true }
    );
  }
}

let localDatabase;
const server = http.createServer(app);

async function shutdown() {
  if (server.listening) {
    await new Promise((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve());
    });
  }
  try {
    await mongoose.disconnect();
  } finally {
    if (localDatabase) {
      await localDatabase.stop({ doCleanup: false });
    }
  }
}

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.once(signal, () => {
    shutdown().then(() => process.exit(0)).catch((error) => {
      console.error("Could not shut down cleanly.", error);
      process.exit(1);
    });
  });
}

try {
  let mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) {
    const databasePath = path.join(currentDirectory, ".data");
    await mkdir(databasePath, { recursive: true });
    console.log("Starting local MongoDB. The first run may download MongoDB.");
    localDatabase = await MongoMemoryServer.create({
      instance: { dbPath: databasePath, storageEngine: "wiredTiger" }
    });
    mongoUri = localDatabase.getUri("food_truck");
  }
  await mongoose.connect(mongoUri);
  await seedStarterData();
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, () => {
      server.off("error", reject);
      resolve();
    });
  });
  console.log(`Schmunck's Sandwhich Shack is running at http://localhost:${port}`);
} catch (error) {
  console.error("Could not start the application.", error);
  await shutdown();
  process.exitCode = 1;
}
