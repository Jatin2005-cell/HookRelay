
import {
  createEndpoint,
  getEndpoints,
  getEndpointById,
  updateEndpoint,
  deleteEndpoint,
} from "../services/endpoint.service.js";

export async function registerEndpoint(req, res, next) {
  try {
    const endpoint = await createEndpoint(req.body);

    return res.status(201).json({
      success: true,
      message: "Webhook endpoint created",
      data: endpoint,
    });
  } catch (error) {
    next(error);
  }
}


export async function listEndpoints(req, res, next) {
  try {
    const result = await getEndpoints(req.query);

    return res.status(200).json({
      success: true,
      source: result.source,
      count: result.endpoints.length,
      data: result.endpoints,
      pagination: result.pagination,
    });
  } catch (error) {
    next(error);
  }
}


export async function getEndpoint(req, res, next) {
  try {
    const endpoint = await getEndpointById(req.params.id);

    return res.status(200).json({
      success: true,
      data: endpoint,
    });
  } catch (error) {
    next(error);
  }
}

export async function editEndpoint(req, res, next) {
  try {
    const endpoint = await updateEndpoint(
      req.params.id,
      req.body
    );

    return res.status(200).json({
      success: true,
      message: "Endpoint updated successfully",
      data: endpoint,
    });
  } catch (error) {
    next(error);
  }
}

export async function removeEndpoint(req, res, next) {
  try {
    const result = await deleteEndpoint(req.params.id);

    return res.status(200).json({
      success: true,
      message: result.message,
      data: {
        id: result.id,
      },
    });
  } catch (error) {
    next(error);
  }
}
