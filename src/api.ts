import axios from "axios";

export class AbrApi {
    private guid: string;
    private baseUrl = "https://abr.business.gov.au/json";

    constructor(guid: string) {
        this.guid = guid;
    }

    private async fetchAndParse(endpoint: string, params: Record<string, string>): Promise<any> {
        try {
            const response = await axios.get(`${this.baseUrl}/${endpoint}`, {
                params: { ...params, guid: this.guid },
                responseType: "text" // Force text so we can intercept and parse the JSONP
            });

            return this.parseJsonp(response.data);
        } catch (error) {
            throw new Error(`ABR API Request Failed: ${error instanceof Error ? error.message : String(error)}`);
        }
    }

    private parseJsonp(data: string): any {
        const start = data.indexOf("{");
        const end = data.lastIndexOf("}");
        
        if (start !== -1 && end !== -1) {
            try {
                return JSON.parse(data.substring(start, end + 1));
            } catch (e) {
                throw new Error("Failed to parse extracted JSON from ABR response.");
            }
        }
        return { error: "Invalid API response format received", rawData: data };
    }

    async lookupAbn(abn: string) {
        // ABR expects numbers without spaces
        const cleanAbn = abn.replace(/\s+/g, "");
        return this.fetchAndParse("AbnDetails.aspx", { abn: cleanAbn });
    }

    async lookupAcn(acn: string) {
        const cleanAcn = acn.replace(/\s+/g, "");
        return this.fetchAndParse("AcnDetails.aspx", { acn: cleanAcn });
    }

    async searchByName(name: string) {
        return this.fetchAndParse("MatchingNames.aspx", { name });
    }
}