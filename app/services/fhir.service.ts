import axios from "axios";

// Resolve base URL and optional token from environment (Vite requires direct property access)
const FHIR_BASE_URL = import.meta.env.VITE_FHIR_BASE_URL as string | undefined;
const FHIR_TOKEN = import.meta.env.VITE_FHIR_TOKEN as string | undefined;

if (!FHIR_BASE_URL) {
  console.error("Missing VITE_FHIR_BASE_URL. Set it in your .env file.");
}

const fhirClient = axios.create({
  baseURL: FHIR_BASE_URL,
  headers: {
    "Content-Type": "application/fhir+json",
    Accept: "application/fhir+json",
    ...(FHIR_TOKEN ? { Authorization: `Bearer ${FHIR_TOKEN}` } : {}),
  },
});

type BundleLink = { relation?: string; url?: string };
type FhirBundleEntry = { resource: any; search?: { mode?: string } };
type FhirBundle = { entry?: FhirBundleEntry[]; total?: number; link?: BundleLink[] };

const parseBundle = (bundle: FhirBundle) => {
  const items: any[] = [];
  const included: Record<string, any> = {};
  for (const e of bundle.entry ?? []) {
    const res = e.resource;
    const mode = e.search?.mode;
    if (mode === "include" || mode === "outcome") {
      if (res?.resourceType && res?.id) {
        included[`${res.resourceType}/${res.id}`] = res;
      }
      continue;
    }
    items.push(res);
  }
  const total = bundle.total ?? undefined;
  const nextUrl = bundle.link?.find((l) => l.relation === "next")?.url;
  const prevUrl = bundle.link?.find((l) => l.relation === "previous" || l.relation === "prev")?.url;
  return { items, total, nextUrl, prevUrl, included } as const;
};

export const getResources = async (resourceType: string, params: Record<string, unknown> = {}) => {
  try {
    // Handle array parameters properly for FHIR
    const searchParams = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
      if (Array.isArray(value)) {
        value.forEach(v => searchParams.append(key, String(v)));
      } else {
        searchParams.append(key, String(value));
      }
    }
    const response = await fhirClient.get(`/${resourceType}?${searchParams.toString()}`);
    return parseBundle(response.data as FhirBundle);
  } catch (error) {
    console.error(`Error fetching ${resourceType}:`, error);
    return { items: [], total: 0, nextUrl: undefined, prevUrl: undefined, included: {} };
  }
};

export const getByUrl = async (url: string) => {
  try {
    const isAbsolute = /^https?:\/\//i.test(url);

    if (isAbsolute) {
      const response = await axios.get(url, {
        headers: {
          "Content-Type": "application/fhir+json",
          Accept: "application/fhir+json",
          ...(FHIR_TOKEN ? { Authorization: `Bearer ${FHIR_TOKEN}` } : {}),
        },
      });
      return response.data.resourceType === 'Bundle'
        ? parseBundle(response.data as FhirBundle)
        : { items: [response.data], total: 1, nextUrl: undefined, prevUrl: undefined, included: {} };
    }

    // Relative URL - use configured FHIR base via the axios instance
    const normalized = `/${url.replace(/^\/+/,'')}`;
    const response = await fhirClient.get(normalized);
    return response.data.resourceType === 'Bundle'
      ? parseBundle(response.data as FhirBundle)
      : { items: [response.data], total: 1, nextUrl: undefined, prevUrl: undefined, included: {} };
  } catch (error) {
    console.error(`Error fetching by url: ${url}`, error);
    return { items: [], total: 0, nextUrl: undefined, prevUrl: undefined, included: {} };
  }
};

export const getResourceById = async (resourceType: string, id: string) => {
  try {
    const response = await fhirClient.get(`/${resourceType}/${id}`);
    return response.data;
  } catch (error) {
    console.error(`Error fetching ${resourceType}/${id}:`, error);
    return null;
  }
};

export const createResource = async (resourceType: string, data: object) => {
  try {
    const response = await fhirClient.post(`/${resourceType}`, data);
    return response.data;
  } catch (error) {
    console.error(`Error creating ${resourceType}:`, error);
    return null;
  }
};

export const getPatientEncounters = async (patientId: string) => {
  return getResources("Encounter", { patient: patientId, _sort: "-date" });
};


