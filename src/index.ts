import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { CallToolRequestSchema, ListToolsRequestSchema } from "@modelcontextprotocol/sdk/types.js";
import * as dotenv from "dotenv";
import { AbrApi } from "./api.js";

// Load environment configurations
dotenv.config();

const GUID = process.env.ABR_GUID;
if (!GUID) {
    console.error("Fatal Error: ABR_GUID environment variable is missing in .env");
    process.exit(1);
}

const api = new AbrApi(GUID);

const server = new Server(
    {
        name: "australian-business-verification-mcp",
        version: "1.0.0"
    },
    {
        capabilities: { tools: {} }
    }
);

// Register available tools to the MCP client
server.setRequestHandler(ListToolsRequestSchema, async () => {
    return {
        tools: [
            {
                name: "lookup_abn",
                description: "Lookup Australian business details using an ABN (Australian Business Number). Returns entity name, status, type, and GST info.",
                inputSchema: {
                    type: "object",
                    properties: {
                        abn: { type: "string", description: "The 11-digit ABN (spaces are safely ignored)" }
                    },
                    required: ["abn"]
                }
            },
            {
                name: "lookup_acn",
                description: "Lookup Australian company details using an ACN (Australian Company Number).",
                inputSchema: {
                    type: "object",
                    properties: {
                        acn: { type: "string", description: "The 9-digit ACN" }
                    },
                    required: ["acn"]
                }
            },
            {
                name: "search_by_name",
                description: "Search for active or historical Australian businesses and matching entities by name.",
                inputSchema: {
                    type: "object",
                    properties: {
                        name: { type: "string", description: "The business or entity name to search for" }
                    },
                    required: ["name"]
                }
            }
        ]
    };
});

// Route and handle tool executions
server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const { name, arguments: args } = request.params;

    if (!args) {
        throw new Error(`Arguments are required for tool: ${name}`);
    }

    try {
        let result: any;

        switch (name) {
            case "lookup_abn":
                if (typeof args.abn !== "string") throw new Error("Invalid ABN parameter type");
                result = await api.lookupAbn(args.abn);
                break;

            case "lookup_acn":
                if (typeof args.acn !== "string") throw new Error("Invalid ACN parameter type");
                result = await api.lookupAcn(args.acn);
                break;

            case "search_by_name":
                if (typeof args.name !== "string") throw new Error("Invalid Name parameter type");
                result = await api.searchByName(args.name);
                break;

            default:
                throw new Error(`Unknown tool: ${name}`);
        }

        return {
            content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
            isError: false
        };

    } catch (error) {
        return {
            content: [{ type: "text", text: `Error executing tool ${name}: ${error instanceof Error ? error.message : String(error)}` }],
            isError: true
        };
    }
});

// Start the server using standard I/O streams
async function run() {
    const transport = new StdioServerTransport();
    await server.connect(transport);
    console.error("Australian Business Verification MCP Server running on stdio");
}

run().catch((error) => {
    console.error("Failed to start server:", error);
    process.exit(1);
});