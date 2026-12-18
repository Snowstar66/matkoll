import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ok } from "@/lib/errors";
import { maxRecipePages } from "@/lib/images";

// The Route Handler of the pages of one recipe: the request checks (type, number of photos, the key), and that the
// pages go on to the import job together, in order, as one recipe.

const requireUserForRoute = vi.fn();
vi.mock("@/features/auth/server", () => ({ requireUserForRoute: () => requireUserForRoute() }));

type Image = { data: Uint8Array; mediaType: string };
const startImportJob = vi.fn<(source: { kind: string; image: Image; images?: Image[] }, key: string, startedAt: number) => Promise<Response>>();
vi.mock("../start-import", () => ({ startImportJob: (...args: Parameters<typeof startImportJob>) => startImportJob(...args) }));

vi.mock("@/server/env", () => ({ env: { SITE_URL: "http://localhost:3100" } }));

const { POST } = await import("./route");

const url = "http://localhost:3100/api/ai/jobs/recipe-photos";
const clientKey = "6f1c1e4e-6b1a-4a0e-9d1e-3f4f4f0e6a11";
const png = new Uint8Array(readFileSync(new URL("../../../../../../tests/fixtures/ai/kyl.png", import.meta.url)));

async function post(pages: number, fields: Record<string, string> = { clientKey }) {
  const body = new FormData();
  for (let page = 0; page < pages; page += 1) body.append("image", new Blob([png as BlobPart], { type: "image/png" }), `page-${page}.png`);
  for (const [name, value] of Object.entries(fields)) body.append(name, value);
  const encoded = new Response(body);
  const headers = new Headers({ "content-type": encoded.headers.get("content-type") ?? "" });
  return new Request(url, { method: "POST", body: new Uint8Array(await encoded.arrayBuffer()), headers });
}

beforeEach(() => {
  requireUserForRoute.mockReset().mockResolvedValue({ user: { id: "user", email: "pontus@example.com" } });
  startImportJob.mockReset().mockResolvedValue(Response.json(ok({ job: { id: "job" } }), { status: 202 }));
});

describe("POST /api/ai/jobs/recipe-photos", () => {
  it("hands all the pages, in order, to the import job as one photo import", async () => {
    const response = await POST(await post(3));
    expect(response.status).toBe(202);
    const [input, key] = startImportJob.mock.calls[0]!;
    expect(input.kind).toBe("photo");
    expect(input.images).toHaveLength(3);
    expect(input.image).toBe(input.images![0]);
    expect(input.images!.every((image) => image.mediaType === "image/png")).toBe(true);
    expect(key).toBe(clientKey);
  });

  it("takes a recipe of up to maxRecipePages pages and refuses more", async () => {
    expect((await POST(await post(maxRecipePages))).status).toBe(202);
    startImportJob.mockClear();
    const response = await POST(await post(maxRecipePages + 1));
    expect(response.status).toBe(400);
    expect(startImportJob).not.toHaveBeenCalled();
  });

  it("refuses a request without photos, without a key or from another site, and one that is not a form", async () => {
    expect((await POST(await post(0))).status).toBe(400);
    expect((await POST(await post(2, {}))).status).toBe(400);
    expect((await POST(await post(2, { clientKey: "nope" }))).status).toBe(400);
    expect((await POST(new Request(url, { method: "POST", body: "{}", headers: { "content-type": "application/json" } }))).status).toBe(415);
    const cross = await post(2);
    expect((await POST(new Request(url, { method: "POST", body: await cross.arrayBuffer(), headers: { "content-type": cross.headers.get("content-type") ?? "", origin: "https://evil.example" } }))).status).toBe(403);
    expect(startImportJob).not.toHaveBeenCalled();
  });

  it("answers for a user who is not signed in without reading anything", async () => {
    requireUserForRoute.mockResolvedValue({ response: new Response(null, { status: 401 }) });
    expect((await POST(await post(2))).status).toBe(401);
    expect(startImportJob).not.toHaveBeenCalled();
  });
});
