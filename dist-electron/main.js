import { BrowserWindow, app, ipcMain } from "electron";
import { dirname, join } from "path";
import { fileURLToPath } from "url";
import mongoose from "mongoose";
import fs from "fs";
//#region electron/main.js
var __dirname = dirname(fileURLToPath(import.meta.url));
var mainWindow = null;
var configPath = "";
var UserSchema = new mongoose.Schema({
	id: {
		type: String,
		unique: true,
		required: true
	},
	name: {
		type: String,
		required: true
	},
	email: {
		type: String,
		required: true
	},
	password: { type: String },
	phone: { type: String },
	role: { type: String },
	avatar: { type: String },
	createdAt: { type: String }
}, {
	strict: false,
	timestamps: true
});
var EventSchema = new mongoose.Schema({
	id: {
		type: String,
		unique: true,
		required: true
	},
	title: {
		type: String,
		required: true
	},
	description: { type: String },
	date: { type: String },
	time: { type: String },
	duration: { type: String },
	category: { type: String },
	venue: { type: String },
	price: { type: Number },
	capacity: { type: Number },
	booked: { type: Number },
	status: { type: String },
	image: { type: String },
	staff: { type: Array },
	tasks: { type: Array },
	timeline: { type: Array },
	progress: { type: Number }
}, {
	strict: false,
	timestamps: true
});
var BookingSchema = new mongoose.Schema({
	id: {
		type: String,
		unique: true,
		required: true
	},
	eventId: { type: String },
	eventTitle: { type: String },
	eventDate: { type: String },
	eventTime: { type: String },
	venue: { type: String },
	attendeeName: { type: String },
	attendeeEmail: { type: String },
	attendeePhone: { type: String },
	tickets: { type: Number },
	amount: { type: Number },
	paymentStatus: { type: String },
	createdAt: { type: String }
}, {
	strict: false,
	timestamps: true
});
var ExpenseSchema = new mongoose.Schema({
	id: {
		type: String,
		unique: true,
		required: true
	},
	eventId: { type: String },
	eventTitle: { type: String },
	title: { type: String },
	amount: { type: Number },
	category: { type: String },
	date: { type: String },
	status: { type: String },
	vendor: { type: String },
	notes: { type: String }
}, {
	strict: false,
	timestamps: true
});
var BillingRequestSchema = new mongoose.Schema({
	id: {
		type: String,
		unique: true,
		required: true
	},
	clientId: { type: String },
	clientName: { type: String },
	clientEmail: { type: String },
	eventTitle: { type: String },
	amount: { type: Number },
	status: { type: String },
	dueDate: { type: String },
	description: { type: String },
	items: { type: Array },
	createdAt: { type: String }
}, {
	strict: false,
	timestamps: true
});
var VenueSchema = new mongoose.Schema({
	id: {
		type: String,
		unique: true,
		required: true
	},
	name: {
		type: String,
		required: true
	},
	capacity: { type: Number },
	price: { type: Number },
	address: { type: String },
	amenities: { type: Array },
	image: { type: String },
	status: { type: String }
}, {
	strict: false,
	timestamps: true
});
var RequestSchema = new mongoose.Schema({
	id: {
		type: String,
		unique: true,
		required: true
	},
	userId: { type: String },
	userName: { type: String },
	type: { type: String },
	title: { type: String },
	message: { type: String },
	status: { type: String },
	response: { type: String },
	timestamp: { type: String }
}, {
	strict: false,
	timestamps: true
});
var Models = {
	users: mongoose.models.User || mongoose.model("User", UserSchema),
	events: mongoose.models.Event || mongoose.model("Event", EventSchema),
	bookings: mongoose.models.Booking || mongoose.model("Booking", BookingSchema),
	expenses: mongoose.models.Expense || mongoose.model("Expense", ExpenseSchema),
	billingRequests: mongoose.models.BillingRequest || mongoose.model("BillingRequest", BillingRequestSchema),
	venues: mongoose.models.Venue || mongoose.model("Venue", VenueSchema),
	requests: mongoose.models.Request || mongoose.model("Request", RequestSchema)
};
var createWindow = () => {
	mainWindow = new BrowserWindow({
		width: 1200,
		height: 800,
		webPreferences: {
			preload: join(__dirname, "preload.js"),
			nodeIntegration: false,
			contextIsolation: true
		},
		titleBarStyle: "hidden",
		titleBarOverlay: {
			color: "#1e1e2d",
			symbolColor: "#ffffff"
		}
	});
	if (process.env.VITE_DEV_SERVER_URL) {
		mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL);
		mainWindow.webContents.openDevTools();
	} else mainWindow.loadFile(join(__dirname, "../dist/index.html"));
};
app.whenReady().then(() => {
	configPath = join(app.getPath("userData"), "mongodb-config.json");
	if (fs.existsSync(configPath)) try {
		const config = JSON.parse(fs.readFileSync(configPath, "utf8"));
		if (config.uri) mongoose.connect(config.uri).then(() => {
			console.log("MongoDB Auto-Connected to:", config.uri);
		}).catch((err) => {
			console.error("Failed to auto-connect to MongoDB:", err.message);
		});
	} catch (e) {
		console.error("Error reading MongoDB config file:", e);
	}
	createWindow();
	app.on("activate", () => {
		if (BrowserWindow.getAllWindows().length === 0) createWindow();
	});
});
app.on("window-all-closed", () => {
	if (process.platform !== "darwin") app.quit();
});
ipcMain.handle("mongo:connect", async (event, uri) => {
	try {
		if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
		await mongoose.connect(uri, { serverSelectionTimeoutMS: 5e3 });
		fs.writeFileSync(configPath, JSON.stringify({ uri }, null, 2));
		return {
			success: true,
			message: "Connected to MongoDB successfully!"
		};
	} catch (error) {
		return {
			success: false,
			message: error.message
		};
	}
});
ipcMain.handle("mongo:status", async () => {
	const readyState = mongoose.connection.readyState;
	let status = "disconnected";
	if (readyState === 1) status = "connected";
	else if (readyState === 2) status = "connecting";
	else if (readyState === 3) status = "disconnecting";
	let currentUri = "";
	if (fs.existsSync(configPath)) try {
		currentUri = JSON.parse(fs.readFileSync(configPath, "utf8")).uri || "";
	} catch (_) {}
	return {
		status,
		uri: currentUri
	};
});
ipcMain.handle("mongo:load", async (event, collectionName) => {
	if (mongoose.connection.readyState !== 1) throw new Error("MongoDB is not connected");
	const Model = Models[collectionName];
	if (!Model) throw new Error(`Unknown collection: ${collectionName}`);
	return (await Model.find({})).map((doc) => {
		const obj = doc.toObject();
		delete obj._id;
		delete obj.__v;
		return obj;
	});
});
ipcMain.handle("mongo:save", async (event, collectionName, items) => {
	if (mongoose.connection.readyState !== 1) throw new Error("MongoDB is not connected");
	const Model = Models[collectionName];
	if (!Model) throw new Error(`Unknown collection: ${collectionName}`);
	const itemsToSave = Array.isArray(items) ? items : [items];
	const results = [];
	for (const item of itemsToSave) {
		if (!item.id) continue;
		const res = await Model.findOneAndUpdate({ id: item.id }, item, {
			upsert: true,
			new: true
		});
		results.push(res);
	}
	return {
		success: true,
		count: results.length
	};
});
ipcMain.handle("mongo:sync", async (event, allData) => {
	if (mongoose.connection.readyState !== 1) throw new Error("MongoDB is not connected");
	for (const [collectionName, items] of Object.entries(allData)) {
		const Model = Models[collectionName];
		if (!Model) continue;
		if (Array.isArray(items)) for (const item of items) {
			if (!item.id) continue;
			await Model.findOneAndUpdate({ id: item.id }, item, {
				upsert: true,
				new: true
			});
		}
	}
	return { success: true };
});
//#endregion
