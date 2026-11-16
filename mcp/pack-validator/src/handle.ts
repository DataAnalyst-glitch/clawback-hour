import { TOOL_DEFINITIONS, own, runTool, type ToolContext } from './tools';

export const SERVER_NAME = 'clawback-pack-validator';
export const SERVER_VERSION = '0.1.0';
export const DEFAULT_PROTOCOL_VERSION = '2025-06-18';
export const MAX_LINE_CHARS = 1_000_000;

export type HandleContext = ToolContext;
export type JsonRpcId = string | number;

export interface RpcError {
  readonly code: number;
  readonly message: string;
}

export type JsonRpcResponse =
  | { readonly jsonrpc: '2.0'; readonly id: JsonRpcId | null; readonly result: unknown }
  | { readonly jsonrpc: '2.0'; readonly id: JsonRpcId | null; readonly error: RpcError };

// Fixed messages only. No error ever repeats text from the request.
const PARSE_ERROR: RpcError = { code: -32700, message: 'Parse error' };
const INVALID_REQUEST: RpcError = { code: -32600, message: 'Invalid Request' };
const METHOD_NOT_FOUND: RpcError = { code: -32601, message: 'Method not found' };
const INVALID_PARAMS: RpcError = { code: -32602, message: 'Invalid params' };
const INTERNAL_ERROR: RpcError = { code: -32603, message: 'Internal error' };

const SAFE_VERSION = /^[0-9A-Za-z.-]{1,32}$/;
const EMPTY: Readonly<Record<string, unknown>> = {};

function failure(id: JsonRpcId | null, error: RpcError): JsonRpcResponse {
  return { jsonrpc: '2.0', id, error };
}

function success(id: JsonRpcId, result: unknown): JsonRpcResponse {
  return { jsonrpc: '2.0', id, result };
}

function isObject(value: unknown): value is Readonly<Record<string, unknown>> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** A usable request id is a string or a finite number. Anything else gives null. */
function validId(value: unknown): JsonRpcId | null {
  if (typeof value === 'string') return value;
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  return null;
}

/** Missing params count as an empty object. Present but not an object gives null. */
function paramsObject(params: unknown): Readonly<Record<string, unknown>> | null {
  if (params === undefined) return EMPTY;
  return isObject(params) ? params : null;
}

function initialize(id: JsonRpcId, params: unknown): JsonRpcResponse {
  const p = paramsObject(params);
  if (p === null) return failure(id, INVALID_PARAMS);
  const requested = own(p, 'protocolVersion');
  const protocolVersion =
    typeof requested === 'string' && SAFE_VERSION.test(requested)
      ? requested
      : DEFAULT_PROTOCOL_VERSION;
  return success(id, {
    protocolVersion,
    capabilities: { tools: {} },
    serverInfo: { name: SERVER_NAME, version: SERVER_VERSION },
  });
}

function callTool(id: JsonRpcId, params: unknown, ctx: HandleContext): JsonRpcResponse {
  const p = paramsObject(params);
  if (p === null) return failure(id, INVALID_PARAMS);
  const name = own(p, 'name');
  if (typeof name !== 'string') return failure(id, INVALID_PARAMS);
  const rawArgs = own(p, 'arguments');
  const args = rawArgs === undefined ? EMPTY : isObject(rawArgs) ? rawArgs : null;
  if (args === null) return failure(id, INVALID_PARAMS);
  const result = runTool(name, args, ctx);
  return result === null ? failure(id, INVALID_PARAMS) : success(id, result);
}

function dispatch(
  id: JsonRpcId,
  method: string,
  params: unknown,
  ctx: HandleContext,
): JsonRpcResponse {
  switch (method) {
    case 'initialize':
      return initialize(id, params);
    case 'ping':
      return success(id, {});
    case 'tools/list':
      return success(id, { tools: TOOL_DEFINITIONS });
    case 'tools/call':
      return callTool(id, params, ctx);
    default:
      return failure(id, METHOD_NOT_FOUND);
  }
}

function route(message: unknown, ctx: HandleContext): JsonRpcResponse | null {
  if (!isObject(message)) return failure(null, INVALID_REQUEST);
  const hasId = Object.hasOwn(message, 'id');
  const id = validId(own(message, 'id'));
  const method = own(message, 'method');
  if (own(message, 'jsonrpc') !== '2.0' || typeof method !== 'string' || (hasId && id === null)) {
    return failure(id, INVALID_REQUEST);
  }
  // A request without an id is a notification. It never gets a reply.
  if (id === null) return null;
  return dispatch(id, method, own(message, 'params'), ctx);
}

/**
 * One JSON-RPC message in, one response object out, or null when no reply is due.
 * Pure: no I/O, no clock. Never throws; an unexpected failure becomes error -32603.
 */
export function handle(message: unknown, ctx: HandleContext): JsonRpcResponse | null {
  try {
    return route(message, ctx);
  } catch {
    return failure(null, INTERNAL_ERROR);
  }
}

/** One stdin line in, one stdout line out (without the newline), or null when no reply is due. */
export function handleLine(line: string, ctx: HandleContext): string | null {
  if (line.trim() === '') return null;
  if (line.length > MAX_LINE_CHARS) return JSON.stringify(failure(null, INVALID_REQUEST));
  let message: unknown;
  try {
    message = JSON.parse(line);
  } catch {
    return JSON.stringify(failure(null, PARSE_ERROR));
  }
  const response = handle(message, ctx);
  return response === null ? null : JSON.stringify(response);
}
