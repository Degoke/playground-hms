import axios from "axios";

const fhirClient = axios.create({
  baseURL: "http://hapi.fhir.org/baseR4",
  headers: {
    "Content-Type": "application/fhir+json",
    Accept: "application/fhir+json",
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
    console.log(response.data);
    return parseBundle(response.data as FhirBundle);
  } catch (error) {
    console.error(`Error fetching ${resourceType}:`, error);
    return { items: [], total: 0, nextUrl: undefined, prevUrl: undefined, included: {} };
  }
};

export const getByUrl = async (url: string) => {
  try {
    // If it's a relative URL, construct the full URL
    const fullUrl = url.startsWith('http') ? url : `http://hapi.fhir.org/baseR4/${url}`;
    
    // Use axios directly to respect absolute URLs
    const response = await axios.get(fullUrl, {
      headers: {
        "Content-Type": "application/fhir+json",
        Accept: "application/fhir+json",
      },
    });
    
    // Check if the response is a bundle or a single resource
    if (response.data.resourceType === 'Bundle') {
      return parseBundle(response.data as FhirBundle);
    } else {
      // Single resource
      return response.data;
    }
  } catch (error) {
    console.error(`Error fetching by url: ${url}`, error);
    return null;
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


