declare const worker: {fetch(request: Request, env: {DB?: unknown}): Promise<Response>}; export default worker;
