
import { z } from "zod";
import { isIP } from "node:net";
import { lookup } from "node:dns/promises";
import mongoose from "mongoose";

import Endpoint from "../models/Endpoint.js";
import { deleteCache } from "../utils/cache.js";

const ENDPOINTS_CACHE_KEY = "endpoints:all";

// --------------------
// Input validation
// --------------------

const endpointInputSchema = z
  .object({
    name: z.string().trim().min(1).max(100),
    url: z.string().url().max(2048),
  })
  .strict();

const updateEndpointSchema = z
  .object({
    name: z.string().trim().min(1).max(100).optional(),
    url: z.string().url().max(2048).optional(),
    enabled: z.boolean().optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field is required",
  });

// Pagination query validation
const endpointListQuerySchema = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

// --------------------
// SSRF protection
// --------------------

function isPrivateIPv4(ip) {
  const parts = ip.split(".").map(Number);

  if (parts.length !== 4) return true;

  const [a, b] = parts;

  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 100 && b >= 64 && b <= 127) ||
    a >= 224
  );
}

function isPrivateIPv6(ip) {
  const normalized = ip.toLowerCase();

  return (
    normalized === "::" ||
    normalized === "::1" ||
    normalized.startsWith("fc") ||
    normalized.startsWith("fd") ||
    /^fe[89ab]/.test(normalized) ||
    normalized.startsWith("::ffff:")
  );
}

async function validateDestination(rawUrl) {
  let parsed;

  try {
    parsed = new URL(rawUrl);
  } catch {
    throw Object.assign(new Error("Invalid webhook URL"), {
      statusCode: 400,
    });
  }

  if (
    !["http:", "https:"].includes(parsed.protocol) ||
    parsed.username ||
    parsed.password
  ) {
    throw Object.assign(
      new Error(
        "Only HTTP(S) URLs without embedded credentials are allowed"
      ),
      { statusCode: 400 }
    );
  }

  const hostname = parsed.hostname.toLowerCase();

  if (
    hostname === "localhost" ||
    hostname.endsWith(".localhost") ||
    hostname.endsWith(".local")
  ) {
    throw Object.assign(
      new Error("Private destinations are not allowed"),
      { statusCode: 400 }
    );
  }

  const ipVersion = isIP(hostname);

  if (ipVersion === 4 && isPrivateIPv4(hostname)) {
    throw Object.assign(
      new Error("Private destinations are not allowed"),
      { statusCode: 400 }
    );
  }

  if (ipVersion === 6 && isPrivateIPv6(hostname)) {
    throw Object.assign(
      new Error("Private destinations are not allowed"),
      { statusCode: 400 }
    );
  }

  if (!ipVersion) {
    let addresses;

    try {
      addresses = await lookup(hostname, {
        all: true,
        verbatim: true,
      });
    } catch {
      throw Object.assign(
        new Error("Webhook hostname cannot be resolved"),
        { statusCode: 400 }
      );
    }

    if (
      addresses.length === 0 ||
      addresses.some(({ address }) => {
        const version = isIP(address);

        return version === 4
          ? isPrivateIPv4(address)
          : version === 6
            ? isPrivateIPv6(address)
            : true;
      })
    ) {
      throw Object.assign(
        new Error("Webhook destination is not allowed"),
        { statusCode: 400 }
      );
    }
  }
}

// --------------------
// Create endpoint
// --------------------

export async function createEndpoint(input) {
  const parsed = endpointInputSchema.safeParse(input);

  if (!parsed.success) {
    throw Object.assign(new Error("Invalid endpoint input"), {
      statusCode: 400,
      details: parsed.error.flatten().fieldErrors,
    });
  }

  await validateDestination(parsed.data.url);

  const endpoint = await Endpoint.create(parsed.data);

  // Invalidate old endpoint cache
  await deleteCache(ENDPOINTS_CACHE_KEY);

  return {
    id: endpoint._id.toString(),
    name: endpoint.name,
    url: endpoint.url,
    enabled: endpoint.enabled,
    createdAt: endpoint.createdAt,
  };
}

// --------------------
// Get endpoints with cursor pagination
// --------------------

export async function getEndpoints(query = {}) {
  const parsed = endpointListQuerySchema.safeParse(query);

  if (!parsed.success) {
    throw Object.assign(new Error("Invalid endpoint query"), {
      statusCode: 400,
      details: parsed.error.flatten().fieldErrors,
    });
  }

  const { cursor, limit } = parsed.data;

  if (cursor && !mongoose.isValidObjectId(cursor)) {
    throw Object.assign(new Error("Invalid pagination cursor"), {
      statusCode: 400,
    });
  }

  const filter = cursor
    ? {
        _id: {
          $lt: new mongoose.Types.ObjectId(cursor),
        },
      }
    : {};

  const endpoints = await Endpoint.find(filter)
    .select("_id name url enabled createdAt")
    .sort({ _id: -1 })
    .limit(limit + 1)
    .lean();

  const hasNextPage = endpoints.length > limit;

  const items = endpoints.slice(0, limit);

  const nextCursor =
    hasNextPage && items.length > 0
      ? items[items.length - 1]._id.toString()
      : null;

  const formattedEndpoints = items.map((endpoint) => ({
    id: endpoint._id.toString(),
    name: endpoint.name,
    url: endpoint.url,
    enabled: endpoint.enabled,
    createdAt: endpoint.createdAt,
  }));

  return {
    source: "database",
    endpoints: formattedEndpoints,
    pagination: {
      limit,
      hasNextPage,
      nextCursor,
    },
  };
}

// --------------------
// Validate endpoint ID
// --------------------

function validateEndpointId(id) {
  if (!mongoose.isValidObjectId(id)) {
    throw Object.assign(new Error("Invalid endpoint ID"), {
      statusCode: 400,
    });
  }
}

// --------------------
// Format endpoint
// --------------------

function formatEndpoint(endpoint) {
  return {
    id: endpoint._id.toString(),
    name: endpoint.name,
    url: endpoint.url,
    enabled: endpoint.enabled,
    createdAt: endpoint.createdAt,
    updatedAt: endpoint.updatedAt,
  };
}

// --------------------
// Get one endpoint
// --------------------

export async function getEndpointById(id) {
  validateEndpointId(id);

  const endpoint = await Endpoint.findById(id)
    .select("_id name url enabled createdAt updatedAt")
    .lean();

  if (!endpoint) {
    throw Object.assign(new Error("Endpoint not found"), {
      statusCode: 404,
    });
  }

  return {
    ...endpoint,
    id: endpoint._id.toString(),
  };
}

// --------------------
// Update endpoint
// --------------------

export async function updateEndpoint(id, input) {
  validateEndpointId(id);

  const parsed = updateEndpointSchema.safeParse(input);

  if (!parsed.success) {
    throw Object.assign(new Error("Invalid endpoint update"), {
      statusCode: 400,
      details: parsed.error.flatten().fieldErrors,
    });
  }

  if (parsed.data.url) {
    await validateDestination(parsed.data.url);
  }

  const endpoint = await Endpoint.findByIdAndUpdate(
    id,
    parsed.data,
    {
      new: true,
      runValidators: true,
    }
  );

  if (!endpoint) {
    throw Object.assign(new Error("Endpoint not found"), {
      statusCode: 404,
    });
  }

  await deleteCache(ENDPOINTS_CACHE_KEY);

  return formatEndpoint(endpoint);
}



export async function deleteEndpoint(id) {
  validateEndpointId(id);

  const endpoint = await Endpoint.findByIdAndDelete(id);

  if (!endpoint) {
    throw Object.assign(new Error("Endpoint not found"), {
      statusCode: 404,
    });
  }

  await deleteCache(ENDPOINTS_CACHE_KEY);

  return {
    id: endpoint._id.toString(),
    message: "Endpoint deleted successfully",
  };
}
