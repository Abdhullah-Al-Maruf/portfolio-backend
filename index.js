const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, ".env") });

const express = require("express");
const cors = require("cors");
const { MongoClient, ObjectId } = require("mongodb");

const app = express();
const PORT = Number(process.env.PORT) || 5000;
const MONGODB_URI = process.env.MONGODB_URI?.trim();
const MONGODB_DB_NAME = process.env.MONGODB_DB_NAME?.trim();
const BETTER_AUTH_URL = (
  process.env.BETTER_AUTH_URL ||
  process.env.FRONTEND_URL ||
  "http://localhost:3000"
).replace(/\/+$/, "");
const FRONTEND_URL = (
  process.env.FRONTEND_URL ||
  BETTER_AUTH_URL ||
  "http://localhost:3000"
).replace(/\/+$/, "");
const ADMIN_EMAIL = process.env.ADMIN_EMAIL?.trim().toLowerCase() || "";
const IMAGE_BB_API_KEY = process.env.IMAGE_BB_API_KEY?.trim() || "";

const allowedOrigins = Array.from(
  new Set(
    [FRONTEND_URL, BETTER_AUTH_URL]
      .flatMap((val) => String(val || "").split(","))
      .map((origin) => origin.trim().replace(/\/+$/, ""))
      .filter(Boolean)
  )
);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      console.warn("CORS blocked origin:", origin, "Allowed:", allowedOrigins);
      return callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
    methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

app.use(express.json({ limit: "10mb" }));

const globalForMongo = globalThis;

async function connectDb() {
  if (!MONGODB_URI) {
    throw new Error("Missing MONGODB_URI environment variable.");
  }

  if (!globalForMongo._backendMongoClient) {
    globalForMongo._backendMongoClient = new MongoClient(MONGODB_URI);
  }

  if (!globalForMongo._backendMongoDb) {
    await globalForMongo._backendMongoClient.connect();
    globalForMongo._backendMongoDb = MONGODB_DB_NAME
      ? globalForMongo._backendMongoClient.db(MONGODB_DB_NAME)
      : globalForMongo._backendMongoClient.db();
    console.log(
      `Connected to MongoDB database: ${globalForMongo._backendMongoDb.databaseName}`
    );
  }

  return globalForMongo._backendMongoDb;
}

const RESOURCE_CONFIG = {
  projects: {
    collection: "projects",
    sanitize(body = {}, { partial = false } = {}) {
      const doc = {};
      if (!partial || body.title !== undefined) doc.title = String(body.title || "").trim();
      if (!partial || body.desc !== undefined) doc.desc = String(body.desc || "").trim();
      if (!partial || body.image !== undefined) doc.image = String(body.image || "").trim();
      if (!partial || body.color !== undefined) doc.color = String(body.color || "purple-500").trim();
      if (!partial || body.hex !== undefined) doc.hex = String(body.hex || "#a855f7").trim();
      if (!partial || body.iconKey !== undefined) doc.iconKey = String(body.iconKey || "layout").trim();
      if (!partial || body.live !== undefined) doc.live = String(body.live || "").trim();
      if (!partial || body.repo !== undefined) doc.repo = String(body.repo || "").trim();
      if (!partial || body.server !== undefined) doc.server = String(body.server || "").trim();
      if (!partial || body.tech !== undefined) {
        doc.tech = Array.isArray(body.tech)
          ? body.tech.map((t) => String(t).trim()).filter(Boolean)
          : String(body.tech || "")
              .split(",")
              .map((t) => t.trim())
              .filter(Boolean);
      }
      if (!partial || body.order !== undefined) {
        const parsed = Number(body.order);
        doc.order = Number.isFinite(parsed) ? parsed : 0;
      }
      if (!partial && !doc.title) {
        throw new Error("Project title is required.");
      }
      return doc;
    },
  },
  experiences: {
    collection: "experiences",
    sanitize(body = {}, { partial = false } = {}) {
      const doc = {};
      if (!partial || body.role !== undefined) doc.role = String(body.role || "").trim();
      if (!partial || body.comp !== undefined) doc.comp = String(body.comp || "").trim();
      if (!partial || body.year !== undefined) doc.year = String(body.year || "").trim();
      if (!partial || body.hex !== undefined) doc.hex = String(body.hex || "#e11d48").trim();
      if (!partial || body.iconKey !== undefined) doc.iconKey = String(body.iconKey || "briefcase").trim();
      if (!partial || body.desc !== undefined) doc.desc = String(body.desc || "").trim();
      if (!partial || body.order !== undefined) {
        const parsed = Number(body.order);
        doc.order = Number.isFinite(parsed) ? parsed : 0;
      }
      if (!partial && (!doc.role || !doc.comp)) {
        throw new Error("Role and company are required.");
      }
      return doc;
    },
  },
  educations: {
    collection: "educations",
    sanitize(body = {}, { partial = false } = {}) {
      const doc = {};
      if (!partial || body.degree !== undefined) doc.degree = String(body.degree || "").trim();
      if (!partial || body.school !== undefined) doc.school = String(body.school || "").trim();
      if (!partial || body.year !== undefined) doc.year = String(body.year || "").trim();
      if (!partial || body.hex !== undefined) doc.hex = String(body.hex || "#3b82f6").trim();
      if (!partial || body.iconKey !== undefined) doc.iconKey = String(body.iconKey || "graduationCap").trim();
      if (!partial || body.desc !== undefined) doc.desc = String(body.desc || "").trim();
      if (!partial || body.order !== undefined) {
        const parsed = Number(body.order);
        doc.order = Number.isFinite(parsed) ? parsed : 0;
      }
      if (!partial && (!doc.degree || !doc.school)) {
        throw new Error("Degree and school are required.");
      }
      return doc;
    },
  },
  skills: {
    collection: "skills",
    sanitize(body = {}, { partial = false } = {}) {
      const doc = {};
      if (!partial || body.name !== undefined) doc.name = String(body.name || "").trim();
      if (!partial || body.category !== undefined) {
        doc.category = ["frontend", "backend", "devops"].includes(body.category)
          ? body.category
          : "frontend";
      }
      if (!partial || body.iconKey !== undefined) doc.iconKey = String(body.iconKey || "code").trim();
      if (!partial || body.iconColor !== undefined) doc.iconColor = String(body.iconColor || "#e5e5e5").trim();
      if (!partial || body.order !== undefined) {
        const parsed = Number(body.order);
        doc.order = Number.isFinite(parsed) ? parsed : 0;
      }
      if (!partial && !doc.name) {
        throw new Error("Skill name is required.");
      }
      return doc;
    },
  },
  blogs: {
    collection: "blogs",
    sanitize(body = {}, { partial = false } = {}) {
      const doc = {};
      if (!partial || body.title !== undefined) {
        doc.title = String(body.title || "").trim();
      }
      if (!partial || body.slug !== undefined || body.title !== undefined) {
        const rawSlug = String(body.slug || body.title || "")
          .toLowerCase()
          .trim()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-+|-+$/g, "");
        if (rawSlug) doc.slug = rawSlug;
      }
      if (!partial || body.excerpt !== undefined) {
        doc.excerpt = String(body.excerpt || "").trim();
      }
      if (!partial || body.content !== undefined) {
        doc.content = String(body.content || "").trim();
        const words = doc.content.split(/\s+/).filter(Boolean).length;
        doc.readTime = `${Math.max(1, Math.ceil(words / 200))} min read`;
      }
      if (!partial || body.coverImage !== undefined) {
        doc.coverImage = String(body.coverImage || "").trim();
      }
      if (!partial || body.tags !== undefined) {
        doc.tags = Array.isArray(body.tags)
          ? body.tags.map((t) => String(t).trim()).filter(Boolean)
          : String(body.tags || "")
              .split(",")
              .map((t) => t.trim())
              .filter(Boolean);
      }
      if (!partial || body.published !== undefined) {
        doc.published = body.published === undefined ? true : Boolean(body.published);
      }
      if (!partial && !doc.title) {
        throw new Error("Blog title is required.");
      }
      if (!partial && !doc.content) {
        throw new Error("Blog content is required.");
      }
      if (!partial && !doc.slug) {
        doc.slug = `post-${Date.now()}`;
      }
      return doc;
    },
  },
};

function sanitizeProfile(body = {}) {
  const doc = {};
  if (body.heroTitle !== undefined) doc.heroTitle = String(body.heroTitle).trim();
  if (body.heroSubtitle !== undefined) doc.heroSubtitle = String(body.heroSubtitle).trim();
  if (body.heroDesc !== undefined) doc.heroDesc = String(body.heroDesc).trim();
  if (body.resumeUrl !== undefined) doc.resumeUrl = String(body.resumeUrl).trim();
  if (body.avatarImage !== undefined) doc.avatarImage = String(body.avatarImage).trim();
  if (body.email !== undefined) doc.email = String(body.email).trim();
  if (body.location !== undefined) doc.location = String(body.location).trim();
  if (body.aboutParagraphs !== undefined) {
    doc.aboutParagraphs = Array.isArray(body.aboutParagraphs)
      ? body.aboutParagraphs.map((p) => String(p).trim()).filter(Boolean)
      : String(body.aboutParagraphs || "")
          .split(/\n{2,}/)
          .map((p) => p.trim())
          .filter(Boolean);
  }
  if (body.socialLinks !== undefined && Array.isArray(body.socialLinks)) {
    doc.socialLinks = body.socialLinks
      .map((item) => ({
        iconKey: String(item?.iconKey || "globe").trim(),
        url: String(item?.url || "").trim(),
      }))
      .filter((item) => item.url);
  }
  return doc;
}

function serializeDoc(doc) {
  if (!doc) return null;
  return {
    ...doc,
    _id: doc._id ? String(doc._id) : undefined,
  };
}

async function requireAdmin(req, res, next) {
  try {
    if (!ADMIN_EMAIL) {
      return res.status(500).json({ error: "ADMIN_EMAIL is not configured on backend." });
    }

    const forwardHeaders = {};
    if (req.headers.cookie) forwardHeaders.cookie = req.headers.cookie;
    if (req.headers.authorization) forwardHeaders.authorization = req.headers.authorization;

    if (!forwardHeaders.cookie && !forwardHeaders.authorization) {
      return res.status(401).json({ error: "Authentication required." });
    }

    const sessionRes = await fetch(`${BETTER_AUTH_URL}/api/auth/get-session`, {
      method: "GET",
      headers: forwardHeaders,
    });

    if (!sessionRes.ok) {
      return res.status(401).json({ error: "Invalid or expired session." });
    }

    const session = await sessionRes.json();
    const userEmail = session?.user?.email?.trim().toLowerCase();

    if (!userEmail) {
      return res.status(401).json({ error: "Authentication required." });
    }

    if (userEmail !== ADMIN_EMAIL) {
      return res.status(403).json({ error: "Forbidden: admin access only." });
    }

    req.adminUser = session.user;
    return next();
  } catch (error) {
    console.error("Session verification error:", error);
    return res.status(502).json({ error: "Could not verify session with auth server." });
  }
}

// ── Health & Combined Read Endpoints ─────────────────────────────────────────

app.get("/", (_req, res) => {
  res.json({ ok: true, service: "portfolio-backend" });
});

app.get("/api/health", async (_req, res) => {
  try {
    const database = await connectDb();
    await database.command({ ping: 1 });
    res.json({ ok: true, database: database.databaseName });
  } catch (error) {
    res.status(500).json({ ok: false, error: error.message });
  }
});

app.get("/api/portfolio", async (_req, res) => {
  try {
    const database = await connectDb();
    const [projects, experiences, educations, skills, profile, resumeMeta, blogs] = await Promise.all([
      database.collection("projects").find().sort({ order: 1, createdAt: 1 }).toArray(),
      database.collection("experiences").find().sort({ order: 1, createdAt: 1 }).toArray(),
      database.collection("educations").find().sort({ order: 1, createdAt: 1 }).toArray(),
      database.collection("skills").find().sort({ order: 1, createdAt: 1 }).toArray(),
      database.collection("profile").findOne({ _id: "main" }),
      database.collection("resumes").findOne({ _id: "main" }, { projection: { data: 0 } }),
      database.collection("blogs").find({}, { projection: { content: 0 } }).sort({ createdAt: -1 }).toArray(),
    ]);

    res.json({
      projects: projects.map(serializeDoc),
      experiences: experiences.map(serializeDoc),
      educations: educations.map(serializeDoc),
      skills: skills.map(serializeDoc),
      profile: serializeDoc(profile),
      blogs: blogs.map(serializeDoc),
      resume: resumeMeta
        ? {
            fileName: resumeMeta.fileName || "resume.pdf",
            size: resumeMeta.size || 0,
            updatedAt: resumeMeta.updatedAt || null,
          }
        : null,
    });
  } catch (error) {
    console.error("GET /api/portfolio error:", error);
    res.status(500).json({ error: "Failed to load portfolio data." });
  }
});

// ── Profile Singleton Routes ─────────────────────────────────────────────────

app.get("/api/profile", async (_req, res) => {
  try {
    const database = await connectDb();
    const profile = await database.collection("profile").findOne({ _id: "main" });
    res.json(serializeDoc(profile) || {});
  } catch (error) {
    console.error("GET /api/profile error:", error);
    res.status(500).json({ error: "Failed to load profile." });
  }
});

app.patch("/api/profile", requireAdmin, async (req, res) => {
  try {
    const database = await connectDb();
    const update = sanitizeProfile(req.body);
    update.updatedAt = new Date();

    const result = await database.collection("profile").findOneAndUpdate(
      { _id: "main" },
      { $set: update },
      { upsert: true, returnDocument: "after" }
    );

    res.json(serializeDoc(result));
  } catch (error) {
    console.error("PATCH /api/profile error:", error);
    res.status(400).json({ error: error.message || "Failed to update profile." });
  }
});

// ── ImgBB Server-Side Upload Route ───────────────────────────────────────────

app.post("/api/upload", requireAdmin, async (req, res) => {
  try {
    if (!IMAGE_BB_API_KEY) {
      return res.status(500).json({ error: "IMAGE_BB_API_KEY is not configured in .env." });
    }

    const rawImage = String(req.body?.image || "").trim();
    if (!rawImage) {
      return res.status(400).json({ error: "Image data is required." });
    }

    const base64Image = rawImage.includes("base64,")
      ? rawImage.split("base64,")[1]
      : rawImage;

    const formData = new URLSearchParams();
    formData.append("image", base64Image);
    if (req.body?.name) {
      formData.append("name", String(req.body.name).slice(0, 80));
    }

    const imgbbRes = await fetch(
      `https://api.imgbb.com/1/upload?key=${encodeURIComponent(IMAGE_BB_API_KEY)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: formData.toString(),
      }
    );

    const imgbbData = await imgbbRes.json();

    if (!imgbbRes.ok || !imgbbData?.success) {
      return res.status(502).json({
        error: imgbbData?.error?.message || "ImgBB upload failed.",
      });
    }

    return res.status(201).json({
      url: imgbbData.data.display_url || imgbbData.data.url,
      deleteUrl: imgbbData.data.delete_url || "",
    });
  } catch (error) {
    console.error("POST /api/upload error:", error);
    return res.status(500).json({ error: "Failed to upload image." });
  }
});

// ── Resume PDF Routes (stored in MongoDB) ────────────────────────────────────

app.get("/api/resume/meta", async (_req, res) => {
  try {
    const database = await connectDb();
    const doc = await database
      .collection("resumes")
      .findOne({ _id: "main" }, { projection: { data: 0 } });

    if (!doc) {
      return res.json({ exists: false });
    }

    return res.json({
      exists: true,
      fileName: doc.fileName || "resume.pdf",
      size: doc.size || 0,
      updatedAt: doc.updatedAt || null,
    });
  } catch (error) {
    console.error("GET /api/resume/meta error:", error);
    return res.status(500).json({ error: "Failed to load resume metadata." });
  }
});

app.get("/api/resume", async (req, res) => {
  try {
    const database = await connectDb();
    const doc = await database.collection("resumes").findOne({ _id: "main" });

    if (!doc || !doc.data) {
      return res.status(404).json({ error: "No resume uploaded yet." });
    }

    const pdfBuffer = Buffer.isBuffer(doc.data)
      ? doc.data
      : Buffer.from(doc.data.buffer || doc.data);

    const safeName = String(doc.fileName || "resume.pdf").replace(/["\r\n]/g, "");
    const disposition = req.query.download === "1" ? "attachment" : "inline";

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `${disposition}; filename="${safeName}"`
    );
    res.setHeader("Cache-Control", "no-store");
    return res.send(pdfBuffer);
  } catch (error) {
    console.error("GET /api/resume error:", error);
    return res.status(500).json({ error: "Failed to serve resume PDF." });
  }
});

app.post("/api/resume", requireAdmin, async (req, res) => {
  try {
    const rawData = String(req.body?.fileData || "").trim();
    if (!rawData) {
      return res.status(400).json({ error: "PDF file data is required." });
    }

    const base64 = rawData.includes("base64,")
      ? rawData.split("base64,")[1]
      : rawData;
    const pdfBuffer = Buffer.from(base64, "base64");

    if (pdfBuffer.length === 0) {
      return res.status(400).json({ error: "Uploaded file is empty." });
    }

    // Keep under 3.2 MB raw so base64 JSON stays safely under Vercel's 4.5 MB limit
    if (pdfBuffer.length > 3.2 * 1024 * 1024) {
      return res.status(413).json({
        error: "PDF must be 3 MB or smaller.",
      });
    }

    if (pdfBuffer.subarray(0, 4).toString("ascii") !== "%PDF") {
      return res.status(400).json({
        error: "Invalid file. Please upload a valid PDF document.",
      });
    }

    const rawName = String(req.body?.fileName || "resume.pdf").trim();
    const fileName = rawName.toLowerCase().endsWith(".pdf")
      ? rawName
      : `${rawName}.pdf`;
    const updatedAt = new Date();

    const database = await connectDb();
    await database.collection("resumes").updateOne(
      { _id: "main" },
      {
        $set: {
          fileName,
          contentType: "application/pdf",
          size: pdfBuffer.length,
          data: pdfBuffer,
          updatedAt,
        },
      },
      { upsert: true }
    );

    return res.status(201).json({
      ok: true,
      exists: true,
      fileName,
      size: pdfBuffer.length,
      updatedAt,
    });
  } catch (error) {
    console.error("POST /api/resume error:", error);
    return res.status(500).json({ error: "Failed to save resume PDF." });
  }
});

app.delete("/api/resume", requireAdmin, async (_req, res) => {
  try {
    const database = await connectDb();
    await database.collection("resumes").deleteOne({ _id: "main" });
    return res.json({ ok: true });
  } catch (error) {
    console.error("DELETE /api/resume error:", error);
    return res.status(500).json({ error: "Failed to delete resume." });
  }
});

// ── Single Blog Post by Slug ─────────────────────────────────────────────────

app.get("/api/blog/:slug", async (req, res) => {
  try {
    const database = await connectDb();
    const slug = String(req.params.slug || "").trim().toLowerCase();
    const post = await database
      .collection("blogs")
      .findOne({ slug, published: true });

    if (!post) {
      return res.status(404).json({ error: "Blog post not found." });
    }

    return res.json(serializeDoc(post));
  } catch (error) {
    console.error(`GET /api/blog/${req.params.slug} error:`, error);
    return res.status(500).json({ error: "Failed to load blog post." });
  }
});

// ── Resource CRUD Routes (projects, experiences, educations, skills, blogs) ──

function getResourceConfig(req, res) {
  const config = RESOURCE_CONFIG[req.params.resource];
  if (!config) {
    res.status(404).json({ error: `Unknown resource: ${req.params.resource}` });
    return null;
  }
  return config;
}

app.get("/api/:resource", async (req, res) => {
  const config = getResourceConfig(req, res);
  if (!config) return;

  try {
    const database = await connectDb();
    const isBlogs = req.params.resource === "blogs";
    const filter =
      isBlogs && req.query.published === "true" ? { published: true } : {};
    const sort = isBlogs ? { createdAt: -1 } : { order: 1, createdAt: 1 };

    const items = await database
      .collection(config.collection)
      .find(filter)
      .sort(sort)
      .toArray();
    res.json(items.map(serializeDoc));
  } catch (error) {
    console.error(`GET /api/${req.params.resource} error:`, error);
    res.status(500).json({ error: "Failed to fetch items." });
  }
});

app.post("/api/:resource", requireAdmin, async (req, res) => {
  const config = getResourceConfig(req, res);
  if (!config) return;

  try {
    const database = await connectDb();
    const doc = config.sanitize(req.body, { partial: false });
    const now = new Date();
    doc.createdAt = now;
    doc.updatedAt = now;

    if (req.params.resource === "blogs" && doc.slug) {
      const existing = await database
        .collection("blogs")
        .findOne({ slug: doc.slug });
      if (existing) {
        doc.slug = `${doc.slug}-${Date.now().toString().slice(-4)}`;
      }
    } else if (req.body.order === undefined) {
      doc.order = await database.collection(config.collection).countDocuments();
    }

    const result = await database.collection(config.collection).insertOne(doc);
    res.status(201).json(serializeDoc({ ...doc, _id: result.insertedId }));
  } catch (error) {
    console.error(`POST /api/${req.params.resource} error:`, error);
    res.status(400).json({ error: error.message || "Failed to create item." });
  }
});

app.patch("/api/:resource/:id", requireAdmin, async (req, res) => {
  const config = getResourceConfig(req, res);
  if (!config) return;

  if (!ObjectId.isValid(req.params.id)) {
    return res.status(400).json({ error: "Invalid item ID." });
  }

  try {
    const database = await connectDb();
    const update = config.sanitize(req.body, { partial: true });
    if (Object.keys(update).length === 0) {
      return res.status(400).json({ error: "No valid fields provided." });
    }
    update.updatedAt = new Date();

    const result = await database.collection(config.collection).findOneAndUpdate(
      { _id: new ObjectId(req.params.id) },
      { $set: update },
      { returnDocument: "after" }
    );

    if (!result) {
      return res.status(404).json({ error: "Item not found." });
    }

    return res.json(serializeDoc(result));
  } catch (error) {
    console.error(`PATCH /api/${req.params.resource}/${req.params.id} error:`, error);
    return res.status(400).json({ error: error.message || "Failed to update item." });
  }
});

app.delete("/api/:resource/:id", requireAdmin, async (req, res) => {
  const config = getResourceConfig(req, res);
  if (!config) return;

  if (!ObjectId.isValid(req.params.id)) {
    return res.status(400).json({ error: "Invalid item ID." });
  }

  try {
    const database = await connectDb();
    const result = await database
      .collection(config.collection)
      .deleteOne({ _id: new ObjectId(req.params.id) });

    if (result.deletedCount === 0) {
      return res.status(404).json({ error: "Item not found." });
    }

    return res.json({ ok: true, id: req.params.id });
  } catch (error) {
    console.error(`DELETE /api/${req.params.resource}/${req.params.id} error:`, error);
    return res.status(500).json({ error: "Failed to delete item." });
  }
});

// Global JSON error handler (avoids leaking HTML stack traces in production)
app.use((err, _req, res, _next) => {
  if (err && err.message === "Not allowed by CORS") {
    return res.status(403).json({ error: "Origin not allowed by CORS." });
  }
  console.error("Unhandled server error:", err);
  return res.status(500).json({ error: "Internal server error." });
});

// Only start a persistent listener outside Vercel serverless runtime
if (!process.env.VERCEL) {
  connectDb()
    .then(() => {
      app.listen(PORT, () => {
        console.log(`Express backend running at http://localhost:${PORT}`);
        console.log(`Verifying sessions against ${BETTER_AUTH_URL}`);
      });
    })
    .catch((error) => {
      console.error("Failed to connect to MongoDB on startup:", error);
      process.exit(1);
    });
}

module.exports = app;
