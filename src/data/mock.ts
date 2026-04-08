export const PERSONAS = [
  { id: 'tenant-admin', name: 'Alex Chen', email: 'alex@contoso.com', role: 'TENANT_ADMIN', initials: 'AC' },
  { id: 'workspace-admin', name: 'Sam Rivera', email: 'sam@contoso.com', role: 'WORKSPACE_ADMIN', initials: 'SR' },
  { id: 'workspace-user', name: 'Jordan Lee', email: 'jordan@contoso.com', role: 'WORKSPACE_USER', initials: 'JL' },
];

export const WORKSPACES = [
  {
    id: 'ws-1', name: 'Product Team', memberCount: 8, dataSources: 2,
    lastOpened: new Date('2026-04-06T08:42:00'), owned: true, aiActive: false,
    memberNames: ['Sam Rivera', 'Jordan Lee', 'Morgan Kim', 'Casey Brown', '+4 more'],
  },
  {
    id: 'ws-2', name: 'Engineering', memberCount: 14, dataSources: 3,
    lastOpened: new Date('2026-04-06T09:55:00'), owned: false, aiActive: true,
    memberNames: ['Alex Chen', 'Sam Rivera', 'Casey Brown', '+11 more'],
  },
  {
    id: 'ws-3', name: 'Customer Research', memberCount: 4, dataSources: 1,
    lastOpened: new Date('2026-04-05T14:20:00'), owned: false, aiActive: false,
    memberNames: ['Jordan Lee', 'Morgan Kim', 'Casey Brown', 'Alex Chen'],
  },
  {
    id: 'ws-4', name: 'My Workspace', memberCount: 1, dataSources: 0,
    lastOpened: new Date('2026-04-06T09:58:00'), owned: true, aiActive: false,
    memberNames: ['Jordan Lee'],
  },
  {
    id: 'ws-5', name: 'Sales Enablement', memberCount: 6, dataSources: 2,
    lastOpened: new Date('2026-04-04T11:05:00'), owned: false, aiActive: false,
    memberNames: ['Alex Chen', 'Morgan Kim', '+4 more'],
  },
  {
    id: 'ws-6', name: 'Legal & Compliance', memberCount: 3, dataSources: 1,
    lastOpened: new Date('2026-04-03T09:30:00'), owned: false, aiActive: false,
    memberNames: ['Casey Brown', 'Alex Chen', 'Jordan Lee'],
  },
];

// ─── Library: Knowledge ────────────────────────────────────────────────────

export type NodeStatus = 'indexed' | 'not_indexed' | 'indexing';

export interface KnowledgeNode {
  id: string;
  name: string;
  type: 'site' | 'drive' | 'library' | 'channel' | 'folder' | 'file' | 'workspace_folder';
  status?: NodeStatus;
  children?: KnowledgeNode[];
  sizeBytes?: number;
  indexedAt?: string;
  itemCount?: number; // for containers
}

export const SHAREPOINT_TREE: KnowledgeNode[] = [
  {
    id: 'sp-site-1', name: 'Contoso Intranet', type: 'site', itemCount: 3,
    children: [
      {
        id: 'sp-lib-1', name: 'Shared Documents', type: 'library', itemCount: 2,
        children: [
          {
            id: 'sp-f-product', name: 'Product', type: 'folder', itemCount: 3,
            children: [
              { id: 'sp-fi-1', name: 'Product Roadmap 2026.docx', type: 'file', status: 'indexed', sizeBytes: 245760, indexedAt: '2026-04-05' },
              { id: 'sp-fi-2', name: 'Q1 OKRs.xlsx', type: 'file', status: 'indexed', sizeBytes: 102400, indexedAt: '2026-04-05' },
              { id: 'sp-fi-3', name: 'Q2 Planning.pptx', type: 'file', status: 'not_indexed', sizeBytes: 3145728 },
            ],
          },
          {
            id: 'sp-f-eng', name: 'Engineering', type: 'folder', itemCount: 4,
            children: [
              { id: 'sp-fi-4', name: 'Engineering Handbook.pdf', type: 'file', status: 'indexed', sizeBytes: 1048576, indexedAt: '2026-04-03' },
              { id: 'sp-fi-5', name: 'API Documentation v4.md', type: 'file', status: 'indexed', sizeBytes: 491520, indexedAt: '2026-04-03' },
              {
                id: 'sp-f-adrs', name: 'ADRs', type: 'folder', itemCount: 2,
                children: [
                  { id: 'sp-fi-6', name: 'ADR-001 Auth Strategy.md', type: 'file', status: 'indexed', sizeBytes: 20480, indexedAt: '2026-04-01' },
                  { id: 'sp-fi-7', name: 'ADR-002 Data Storage.md', type: 'file', status: 'not_indexed', sizeBytes: 18432 },
                ],
              },
              { id: 'sp-fi-8', name: 'System Architecture.drawio', type: 'file', status: 'not_indexed', sizeBytes: 204800 },
            ],
          },
        ],
      },
      {
        id: 'sp-lib-2', name: 'Site Assets', type: 'library', itemCount: 1,
        children: [
          { id: 'sp-fi-9', name: 'Brand Guidelines.pdf', type: 'file', status: 'indexed', sizeBytes: 12582912, indexedAt: '2026-03-28' },
        ],
      },
    ],
  },
  {
    id: 'sp-site-2', name: 'HR Portal', type: 'site', itemCount: 1,
    children: [
      {
        id: 'sp-lib-3', name: 'HR Documents', type: 'library', itemCount: 2,
        children: [
          { id: 'sp-fi-10', name: 'Employee Handbook 2026.pdf', type: 'file', status: 'not_indexed', sizeBytes: 2097152 },
          { id: 'sp-fi-11', name: 'Benefits Overview.docx', type: 'file', status: 'not_indexed', sizeBytes: 524288 },
        ],
      },
    ],
  },
  {
    id: 'sp-site-3', name: 'Finance', type: 'site', itemCount: 1,
    children: [
      {
        id: 'sp-lib-4', name: 'Finance Reports', type: 'library', itemCount: 2,
        children: [
          { id: 'sp-fi-12', name: 'Pricing Model v3.xlsx', type: 'file', status: 'indexed', sizeBytes: 163840, indexedAt: '2026-04-02' },
          { id: 'sp-fi-13', name: 'Q4 2025 Actuals.xlsx', type: 'file', status: 'not_indexed', sizeBytes: 819200 },
        ],
      },
    ],
  },
];

export const GDRIVE_TREE: KnowledgeNode[] = [
  {
    id: 'gd-drive-1', name: 'My Drive', type: 'drive', itemCount: 2,
    children: [
      {
        id: 'gd-f-research', name: 'Research', type: 'folder', itemCount: 3,
        children: [
          { id: 'gd-fi-1', name: 'Customer Research Notes.docx', type: 'file', status: 'indexed', sizeBytes: 327680, indexedAt: '2026-04-04' },
          { id: 'gd-fi-2', name: 'Interview Transcripts Q4.docx', type: 'file', status: 'indexed', sizeBytes: 61440, indexedAt: '2026-04-04' },
          { id: 'gd-fi-3', name: 'Competitive Analysis.pptx', type: 'file', status: 'not_indexed', sizeBytes: 8388608 },
        ],
      },
      {
        id: 'gd-f-strategy', name: 'Strategy', type: 'folder', itemCount: 2,
        children: [
          { id: 'gd-fi-4', name: 'Annual Strategy 2026.pptx', type: 'file', status: 'not_indexed', sizeBytes: 5242880 },
          { id: 'gd-fi-5', name: 'OKR Tracker.sheets', type: 'file', status: 'indexing', sizeBytes: 77824 },
        ],
      },
    ],
  },
  {
    id: 'gd-drive-2', name: 'Shared Drives / Product Team', type: 'drive', itemCount: 1,
    children: [
      {
        id: 'gd-f-specs', name: 'Specs & Designs', type: 'folder', itemCount: 2,
        children: [
          { id: 'gd-fi-6', name: 'ReN3 UI Spec v2.figma', type: 'file', status: 'not_indexed', sizeBytes: 15728640 },
          { id: 'gd-fi-7', name: 'Onboarding Flow.pdf', type: 'file', status: 'indexed', sizeBytes: 1048576, indexedAt: '2026-04-05' },
        ],
      },
    ],
  },
];

export const NFS_TREE: KnowledgeNode[] = [
  {
    id: 'nfs-drive-1', name: '\\\\CONTOSO-NAS\\Engineering', type: 'drive', itemCount: 2,
    children: [
      {
        id: 'nfs-f-builds', name: 'build-artifacts', type: 'folder', itemCount: 2,
        children: [
          { id: 'nfs-fi-1', name: 'release-notes-v4.2.txt', type: 'file', status: 'indexed', sizeBytes: 8192, indexedAt: '2026-04-01' },
          { id: 'nfs-fi-2', name: 'release-notes-v4.1.txt', type: 'file', status: 'indexed', sizeBytes: 7680, indexedAt: '2026-03-15' },
        ],
      },
      {
        id: 'nfs-f-docs', name: 'internal-docs', type: 'folder', itemCount: 3,
        children: [
          { id: 'nfs-fi-3', name: 'infra-runbook.md', type: 'file', status: 'indexed', sizeBytes: 40960, indexedAt: '2026-03-20' },
          { id: 'nfs-fi-4', name: 'deployment-checklist.md', type: 'file', status: 'not_indexed', sizeBytes: 12288 },
          { id: 'nfs-fi-5', name: 'incident-response.md', type: 'file', status: 'not_indexed', sizeBytes: 28672 },
        ],
      },
    ],
  },
  {
    id: 'nfs-drive-2', name: '\\\\CONTOSO-NAS\\Finance', type: 'drive', itemCount: 1,
    children: [
      {
        id: 'nfs-f-archive', name: 'archive-2025', type: 'folder', itemCount: 2,
        children: [
          { id: 'nfs-fi-6', name: 'audit-log-2025.csv', type: 'file', status: 'not_indexed', sizeBytes: 2097152 },
          { id: 'nfs-fi-7', name: 'budget-final-2025.xlsx', type: 'file', status: 'not_indexed', sizeBytes: 524288 },
        ],
      },
    ],
  },
];

export interface SalesforceObject {
  id: string;
  name: string;
  label: string;
  fields: { name: string; label: string; type: string }[];
}

export const SALESFORCE_OBJECTS: SalesforceObject[] = [
  {
    id: 'sf-account', name: 'Account', label: 'Accounts',
    fields: [
      { name: 'Id', label: 'Account ID', type: 'id' },
      { name: 'Name', label: 'Account Name', type: 'string' },
      { name: 'Industry', label: 'Industry', type: 'picklist' },
      { name: 'AnnualRevenue', label: 'Annual Revenue', type: 'currency' },
      { name: 'NumberOfEmployees', label: 'Employees', type: 'int' },
      { name: 'OwnerId', label: 'Owner', type: 'reference' },
      { name: 'CreatedDate', label: 'Created Date', type: 'datetime' },
    ],
  },
  {
    id: 'sf-opportunity', name: 'Opportunity', label: 'Opportunities',
    fields: [
      { name: 'Id', label: 'Opportunity ID', type: 'id' },
      { name: 'Name', label: 'Opportunity Name', type: 'string' },
      { name: 'AccountId', label: 'Account', type: 'reference' },
      { name: 'StageName', label: 'Stage', type: 'picklist' },
      { name: 'Amount', label: 'Amount', type: 'currency' },
      { name: 'CloseDate', label: 'Close Date', type: 'date' },
      { name: 'Probability', label: 'Probability %', type: 'percent' },
    ],
  },
  {
    id: 'sf-contact', name: 'Contact', label: 'Contacts',
    fields: [
      { name: 'Id', label: 'Contact ID', type: 'id' },
      { name: 'FirstName', label: 'First Name', type: 'string' },
      { name: 'LastName', label: 'Last Name', type: 'string' },
      { name: 'Email', label: 'Email', type: 'email' },
      { name: 'AccountId', label: 'Account', type: 'reference' },
      { name: 'Title', label: 'Title', type: 'string' },
    ],
  },
  {
    id: 'sf-case', name: 'Case', label: 'Cases',
    fields: [
      { name: 'Id', label: 'Case ID', type: 'id' },
      { name: 'CaseNumber', label: 'Case Number', type: 'string' },
      { name: 'Subject', label: 'Subject', type: 'string' },
      { name: 'Status', label: 'Status', type: 'picklist' },
      { name: 'Priority', label: 'Priority', type: 'picklist' },
      { name: 'AccountId', label: 'Account', type: 'reference' },
    ],
  },
];

export const SALESFORCE_QUERIES = [
  {
    id: 'sfq-1',
    name: 'Open Opportunities > $50k',
    soql: "SELECT Name, AccountId, StageName, Amount, CloseDate FROM Opportunity WHERE Amount > 50000 AND StageName != 'Closed Lost'",
    recordCount: 47,
    lastRun: '2026-04-06',
    preview: [
      { Name: 'Contoso Enterprise Deal', StageName: 'Proposal', Amount: '$125,000', CloseDate: '2026-06-30' },
      { Name: 'Fabrikam Platform License', StageName: 'Negotiation', Amount: '$89,500', CloseDate: '2026-05-15' },
      { Name: 'Northwind AI Expansion', StageName: 'Qualification', Amount: '$210,000', CloseDate: '2026-07-31' },
      { Name: 'Adventure Works Renewal', StageName: 'Proposal', Amount: '$55,200', CloseDate: '2026-05-30' },
    ],
  },
  {
    id: 'sfq-2',
    name: 'High Priority Cases',
    soql: "SELECT CaseNumber, Subject, Status, Priority, AccountId FROM Case WHERE Priority = 'High' AND Status != 'Closed'",
    recordCount: 12,
    lastRun: '2026-04-05',
    preview: [
      { CaseNumber: '00001042', Subject: 'Login failure after SSO update', Status: 'In Progress', Priority: 'High' },
      { CaseNumber: '00001039', Subject: 'Data export timeout', Status: 'New', Priority: 'High' },
      { CaseNumber: '00001035', Subject: 'Permissions not propagating', Status: 'In Progress', Priority: 'High' },
    ],
  },
  {
    id: 'sfq-3',
    name: 'Enterprise Accounts by Revenue',
    soql: "SELECT Name, Industry, AnnualRevenue, NumberOfEmployees FROM Account WHERE AnnualRevenue > 1000000 ORDER BY AnnualRevenue DESC",
    recordCount: 83,
    lastRun: '2026-04-04',
    preview: [
      { Name: 'Contoso Ltd', Industry: 'Technology', AnnualRevenue: '$4.2B', NumberOfEmployees: '12,400' },
      { Name: 'Fabrikam Inc', Industry: 'Manufacturing', AnnualRevenue: '$1.8B', NumberOfEmployees: '6,200' },
      { Name: 'Northwind Traders', Industry: 'Retail', AnnualRevenue: '$1.1B', NumberOfEmployees: '3,800' },
    ],
  },
];

export const SLACK_TREE: KnowledgeNode[] = [
  {
    id: 'sl-ws-1', name: 'Contoso Workspace', type: 'workspace_folder', itemCount: 4,
    children: [
      { id: 'sl-ch-1', name: '# general', type: 'channel', status: 'indexed', itemCount: 1240, indexedAt: '2026-04-06' },
      { id: 'sl-ch-2', name: '# product', type: 'channel', status: 'indexed', itemCount: 892, indexedAt: '2026-04-05' },
      { id: 'sl-ch-3', name: '# engineering', type: 'channel', status: 'indexing', itemCount: 3410 },
      { id: 'sl-ch-4', name: '# design', type: 'channel', status: 'not_indexed', itemCount: 567 },
      { id: 'sl-ch-5', name: '# announcements', type: 'channel', status: 'indexed', itemCount: 104, indexedAt: '2026-04-04' },
      { id: 'sl-dm-1', name: '@ Sam Rivera', type: 'channel', status: 'not_indexed', itemCount: 234 },
      { id: 'sl-dm-2', name: '@ Alex Chen', type: 'channel', status: 'not_indexed', itemCount: 88 },
    ],
  },
];

// ─── Library: Intelligence ─────────────────────────────────────────────────

export type SharingLevel = 'restricted' | 'team' | 'org';
export type ArtifactType = 'pdf' | 'xlsx' | 'docx' | 'md' | 'pptx' | 'json';

export interface Intelligence {
  id: string;
  name: string;
  workspaceId: string;
  workspaceName: string;
  type: ArtifactType;
  sizeBytes: number;
  createdAt: Date;
  prompt: string;
  sharing: SharingLevel;
  members: string[];
  createdBy: string;
}

export const INTELLIGENCE: Intelligence[] = [
  {
    id: 'int-1', name: 'Q1 Product Summary', workspaceId: 'ws-1', workspaceName: 'Product Team',
    type: 'pdf', sizeBytes: 2457600, createdAt: new Date('2026-04-05T14:30:00'),
    prompt: 'Summarise Q1 product progress against OKRs and highlight blockers',
    sharing: 'team', members: ['Jordan Lee', 'Sam Rivera', 'Morgan Kim'],
    createdBy: 'Jordan Lee',
  },
  {
    id: 'int-2', name: 'Roadmap vs Competitive Analysis', workspaceId: 'ws-1', workspaceName: 'Product Team',
    type: 'docx', sizeBytes: 1126400, createdAt: new Date('2026-04-03T10:15:00'),
    prompt: 'Compare our 2026 roadmap against the competitive analysis and identify gaps',
    sharing: 'restricted', members: ['Jordan Lee', 'Sam Rivera'],
    createdBy: 'Sam Rivera',
  },
  {
    id: 'int-3', name: 'Sprint 24 Retro Summary', workspaceId: 'ws-1', workspaceName: 'Product Team',
    type: 'md', sizeBytes: 18432, createdAt: new Date('2026-04-02T16:45:00'),
    prompt: 'Extract action items and sentiment from the Sprint 24 retrospective notes',
    sharing: 'team', members: ['Jordan Lee', 'Sam Rivera', 'Casey Brown', 'Morgan Kim'],
    createdBy: 'Jordan Lee',
  },
  {
    id: 'int-4', name: 'ADR Draft — Auth Strategy v2', workspaceId: 'ws-2', workspaceName: 'Engineering',
    type: 'md', sizeBytes: 45056, createdAt: new Date('2026-04-01T11:20:00'),
    prompt: 'Draft an ADR for the new auth strategy based on existing ADRs and the security policy',
    sharing: 'org', members: [],
    createdBy: 'Casey Brown',
  },
  {
    id: 'int-5', name: 'Incident Report — April 2nd', workspaceId: 'ws-2', workspaceName: 'Engineering',
    type: 'pdf', sizeBytes: 614400, createdAt: new Date('2026-04-02T22:10:00'),
    prompt: 'Generate a formal incident report from the runbook and on-call notes',
    sharing: 'restricted', members: ['Alex Chen', 'Casey Brown'],
    createdBy: 'Casey Brown',
  },
  {
    id: 'int-6', name: 'Customer Persona Summary', workspaceId: 'ws-3', workspaceName: 'Customer Research',
    type: 'pptx', sizeBytes: 8912896, createdAt: new Date('2026-04-04T09:00:00'),
    prompt: 'Build a persona deck from interview transcripts and research notes',
    sharing: 'org', members: [],
    createdBy: 'Jordan Lee',
  },
  {
    id: 'int-7', name: 'Pricing Sensitivity Analysis', workspaceId: 'ws-5', workspaceName: 'Sales Enablement',
    type: 'xlsx', sizeBytes: 409600, createdAt: new Date('2026-04-04T13:30:00'),
    prompt: 'Analyse pricing model v3 against open opportunity data and suggest optimal tiers',
    sharing: 'restricted', members: ['Alex Chen', 'Morgan Kim'],
    createdBy: 'Morgan Kim',
  },
];

export const ACTIVITY_FEED = [
  { id: 'a1', icon: '💬', text: 'Jordan ran a query in Product Team', time: '5m ago', unread: true },
  { id: 'a2', icon: '📎', text: 'Sam saved an artifact in Engineering', time: '23m ago', unread: true },
  { id: 'a3', icon: '✅', text: 'Approval granted for Q1 Summary PDF', time: '1h ago', unread: false },
  { id: 'a4', icon: '🔗', text: 'SharePoint connected to Customer Research', time: '3h ago', unread: false },
  { id: 'a5', icon: '🤖', text: 'Workflow "Weekly Digest" ran successfully', time: '8h ago', unread: false },
];

// ─── Action Items (requires user response) ───────────────────────────────────

export type ActionType = 'review_request' | 'access_request' | 'incomplete_job';

export interface ActionItem {
  id: string;
  type: ActionType;
  from: string;
  fromInitials: string;
  time: string;
  workspace: string;
  urgent?: boolean;
  // review_request
  fileName?: string;
  fileType?: string;
  reviewNote?: string;
  outputContent?: string;
  // access_request
  requestedFile?: string;
  requestReason?: string;
  // incomplete_job
  jobTitle?: string;
  jobStage?: 'plan_ready' | 'executing';
  jobProgress?: number;
  jobPrompt?: string;
}

export const ACTION_ITEMS: ActionItem[] = [
  {
    id: 'act-1',
    type: 'review_request',
    from: 'Sarah Mitchell',
    fromInitials: 'SM',
    time: '12m ago',
    workspace: 'Vendor Management',
    urgent: true,
    fileName: 'Q3 Vendor Risk Assessment',
    fileType: 'docx',
    reviewNote: 'Hi — please review the risk scores for CloudBase and TechPartners before we send to legal. Flagged two potential issues in the data handling section.',
    outputContent: `## Q3 2024 Vendor Risk Assessment\n\n**Overall Risk Level: Medium** · Score 67/100\n\n---\n\n**Contract Compliance — Low Risk** (82/100)\nAll 12 active vendors have current signed agreements. Three contracts expire within 90 days and require renewal: Acme Corp (Jan 14) · DataFlow Ltd (Jan 28) · Nexus Systems (Feb 02)\n\n**Performance Metrics — Medium Risk** (61/100)\n9/12 vendors met Q3 SLA targets. CloudBase Inc missed 3 consecutive monthly targets, triggering penalty clauses under §4.2.\n\n**Data Handling — High Risk** (44/100)\nTechPartners Ltd and GlobalData Inc have not submitted updated data processing agreements required under the Oct 2024 compliance policy revision.\n\n---\n\n**Recommended Actions**\n1. Initiate renewal process for 3 expiring contracts within 7 days\n2. Issue formal SLA breach notice to CloudBase Inc (§4.2)\n3. Request DPA submissions from TechPartners and GlobalData within 14 days`,
  },
  {
    id: 'act-2',
    type: 'access_request',
    from: 'Jordan Lee',
    fromInitials: 'JL',
    time: '34m ago',
    workspace: 'Product Team',
    requestedFile: 'Q3_Operations_Review.xlsx',
    requestReason: 'Need this for the roadmap prioritisation session on Thursday. Will only need read access.',
  },
  {
    id: 'act-3',
    type: 'incomplete_job',
    from: 'Alex Chen',
    fromInitials: 'AC',
    time: '2h ago',
    workspace: 'Legal & Compliance',
    jobTitle: 'ISO 27001 Gap Analysis',
    jobStage: 'plan_ready',
    jobProgress: 35,
    jobPrompt: 'Identify compliance gaps against ISO 27001:2022 requirements across our current information security policies and produce a prioritised remediation roadmap.',
  },
  {
    id: 'act-4',
    type: 'review_request',
    from: 'Morgan Kim',
    fromInitials: 'MK',
    time: '3h ago',
    workspace: 'Sales Enablement',
    fileName: 'Pricing Sensitivity Analysis',
    fileType: 'xlsx',
    reviewNote: 'Analysis is ready for your sign-off. Tier 3 pricing looks particularly strong — would love your take before sharing with the board.',
    outputContent: `## Pricing Sensitivity Analysis — FY26\n\n**Summary:** Tier 2 and Tier 3 pricing models show strongest conversion probability across the open opportunity pipeline.\n\n---\n\n**Tier 1 — $499/mo** · Sensitivity score: 72/100\nHigh churn risk at current price point. 14/32 open opportunities explicitly flagged price as a blocker.\n\n**Tier 2 — $999/mo** · Sensitivity score: 88/100\nOptimal balance of perceived value vs cost. Recommended for mid-market segment.\n\n**Tier 3 — $2,499/mo** · Sensitivity score: 81/100\nEnterprise deals show low price sensitivity. Consider bundling additional professional services to justify.\n\n---\n\n**Recommendation:** Maintain Tier 2 anchor pricing, reduce Tier 1 to $399 to improve top-of-funnel conversion, introduce $3,499 Tier 4 for enterprises requiring dedicated support.`,
  },
  {
    id: 'act-5',
    type: 'access_request',
    from: 'Casey Rivera',
    fromInitials: 'CR',
    time: '5h ago',
    workspace: 'Customer Research',
    requestedFile: 'Customer Persona Summary.pptx',
    requestReason: 'Preparing materials for the Q2 customer advisory board. The persona deck would be very helpful for the opening segment.',
  },
];

export const DATA_SOURCES = [
  { id: 'ds-1', type: 'sharepoint', name: 'SharePoint — Contoso', status: 'connected', fileCount: 12 },
  { id: 'ds-2', type: 'jira', name: 'Jira — Product Board', status: 'connected', fileCount: 0 },
];

// ─── Workspace Members ────────────────────────────────────────────────────────

export interface WorkspaceMember {
  id: string;
  name: string;
  email: string;
  department: string;
  initials: string;
  role: 'admin' | 'member';
  joinedAt: string;
  permissions: {
    canAddMembers: boolean;
    canAddFiles: boolean;
    canReviewPrompts: boolean;
    canCreateAutomations: boolean;
  };
}

export const WORKSPACE_MEMBERS: WorkspaceMember[] = [
  {
    id: 'wm-1', name: 'Sam Rivera', email: 'sam@contoso.com', department: 'Product',
    initials: 'SR', role: 'admin', joinedAt: '2026-01-10',
    permissions: { canAddMembers: true, canAddFiles: true, canReviewPrompts: true, canCreateAutomations: true },
  },
  {
    id: 'wm-2', name: 'Jordan Lee', email: 'jordan@contoso.com', department: 'Product',
    initials: 'JL', role: 'member', joinedAt: '2026-01-15',
    permissions: { canAddMembers: false, canAddFiles: true, canReviewPrompts: false, canCreateAutomations: false },
  },
  {
    id: 'wm-3', name: 'Morgan Kim', email: 'morgan@contoso.com', department: 'Design',
    initials: 'MK', role: 'member', joinedAt: '2026-02-01',
    permissions: { canAddMembers: false, canAddFiles: false, canReviewPrompts: false, canCreateAutomations: false },
  },
  {
    id: 'wm-4', name: 'Casey Brown', email: 'casey@contoso.com', department: 'Engineering',
    initials: 'CB', role: 'member', joinedAt: '2026-02-14',
    permissions: { canAddMembers: false, canAddFiles: true, canReviewPrompts: true, canCreateAutomations: true },
  },
  {
    id: 'wm-5', name: 'Alex Chen', email: 'alex@contoso.com', department: 'Leadership',
    initials: 'AC', role: 'admin', joinedAt: '2026-01-10',
    permissions: { canAddMembers: true, canAddFiles: true, canReviewPrompts: true, canCreateAutomations: true },
  },
];

// ─── Workspace Knowledge (indexed files, scoped to workspace) ─────────────────

export interface WorkspaceFile {
  id: string;
  name: string;
  sourcePath: string;      // original folder path in source system
  sourceType: 'sharepoint' | 'gdrive' | 'nfs' | 'slack';
  sourceName: string;      // display name of the connected source
  sizeBytes: number;
  indexedAt: string;
  memberAccess: string[];  // names of members who have ACL access in source
  metadata: {
    description: string;
    tags: string[];
    language: string;
    contentType: string;
    lastModifiedSource: string;
    chunkCount: number;
  };
}

export const WORKSPACE_FILES: WorkspaceFile[] = [
  {
    id: 'wf-1', name: 'Product Roadmap 2026.docx',
    sourcePath: '/Contoso Intranet/Shared Documents/Product',
    sourceType: 'sharepoint', sourceName: 'SharePoint — Contoso',
    sizeBytes: 245760, indexedAt: '2026-04-05',
    memberAccess: ['Sam Rivera', 'Jordan Lee', 'Morgan Kim', 'Casey Brown', 'Alex Chen'],
    metadata: {
      description: 'Annual product roadmap covering H1 and H2 initiatives, OKR alignment, and resource planning.',
      tags: ['roadmap', 'strategy', 'product', '2026'],
      language: 'English', contentType: 'Word Document',
      lastModifiedSource: '2026-04-04', chunkCount: 42,
    },
  },
  {
    id: 'wf-2', name: 'Q1 OKRs.xlsx',
    sourcePath: '/Contoso Intranet/Shared Documents/Strategy',
    sourceType: 'sharepoint', sourceName: 'SharePoint — Contoso',
    sizeBytes: 102400, indexedAt: '2026-04-05',
    memberAccess: ['Sam Rivera', 'Alex Chen'],
    metadata: {
      description: 'Q1 objectives and key results tracker with progress scores and owner mapping.',
      tags: ['okr', 'q1', 'strategy', 'metrics'],
      language: 'English', contentType: 'Excel Spreadsheet',
      lastModifiedSource: '2026-04-03', chunkCount: 18,
    },
  },
  {
    id: 'wf-3', name: 'Engineering Handbook.pdf',
    sourcePath: '/Contoso Intranet/Shared Documents/Engineering',
    sourceType: 'sharepoint', sourceName: 'SharePoint — Contoso',
    sizeBytes: 1048576, indexedAt: '2026-04-03',
    memberAccess: ['Sam Rivera', 'Jordan Lee', 'Casey Brown', 'Alex Chen'],
    metadata: {
      description: 'Engineering standards, coding guidelines, deployment procedures and on-call runbooks.',
      tags: ['engineering', 'guidelines', 'handbook', 'devops'],
      language: 'English', contentType: 'PDF Document',
      lastModifiedSource: '2026-03-28', chunkCount: 187,
    },
  },
  {
    id: 'wf-4', name: 'ADR-001 Auth Strategy.md',
    sourcePath: '/Contoso Intranet/Shared Documents/Engineering/ADRs',
    sourceType: 'sharepoint', sourceName: 'SharePoint — Contoso',
    sizeBytes: 20480, indexedAt: '2026-04-01',
    memberAccess: ['Casey Brown', 'Alex Chen'],
    metadata: {
      description: 'Architecture decision record for the authentication strategy, covering Entra ID integration and OIDC flow.',
      tags: ['adr', 'auth', 'architecture', 'security', 'entra'],
      language: 'English', contentType: 'Markdown',
      lastModifiedSource: '2026-03-30', chunkCount: 9,
    },
  },
  {
    id: 'wf-5', name: 'Customer Research Notes.docx',
    sourcePath: '/My Drive/Research',
    sourceType: 'gdrive', sourceName: 'Google Drive',
    sizeBytes: 327680, indexedAt: '2026-04-04',
    memberAccess: ['Jordan Lee', 'Morgan Kim'],
    metadata: {
      description: 'Raw notes and themes from 12 customer discovery interviews conducted in Q4 2025.',
      tags: ['research', 'customers', 'discovery', 'interviews', 'ux'],
      language: 'English', contentType: 'Word Document',
      lastModifiedSource: '2026-04-02', chunkCount: 54,
    },
  },
  {
    id: 'wf-6', name: 'Brand Guidelines.pdf',
    sourcePath: '/Contoso Intranet/Site Assets',
    sourceType: 'sharepoint', sourceName: 'SharePoint — Contoso',
    sizeBytes: 12582912, indexedAt: '2026-03-28',
    memberAccess: ['Sam Rivera', 'Morgan Kim', 'Alex Chen'],
    metadata: {
      description: 'Official Contoso brand guidelines covering logo usage, typography, colour palette and tone of voice.',
      tags: ['brand', 'design', 'guidelines', 'marketing'],
      language: 'English', contentType: 'PDF Document',
      lastModifiedSource: '2026-02-15', chunkCount: 76,
    },
  },
];

export const MOCK_FILES = [
  { id: 'f1', name: 'Product Roadmap 2026.docx', path: '/Shared Documents/Product', type: 'file', sizeBytes: 245760, checked: false },
  { id: 'f2', name: 'Q1 OKRs.xlsx', path: '/Shared Documents/Strategy', type: 'file', sizeBytes: 102400, checked: false },
  { id: 'f3', name: 'Design System v2.figma', path: '/Shared Documents/Design', type: 'file', sizeBytes: 5242880, checked: false },
  { id: 'f4', name: 'Engineering Handbook.pdf', path: '/Shared Documents/Eng', type: 'file', sizeBytes: 1048576, checked: false },
  { id: 'f5', name: 'Sprint 24 Retro.docx', path: '/Shared Documents/Agile', type: 'file', sizeBytes: 81920, checked: false },
  { id: 'f6', name: 'Customer Research Notes.docx', path: '/Shared Documents/Research', type: 'file', sizeBytes: 327680, checked: false },
  { id: 'f7', name: 'ADR-001 Auth Strategy.md', path: '/Shared Documents/Eng/ADRs', type: 'file', sizeBytes: 20480, checked: false },
  { id: 'f8', name: 'ADR-002 Data Storage.md', path: '/Shared Documents/Eng/ADRs', type: 'file', sizeBytes: 18432, checked: false },
  { id: 'f9', name: 'Incident Report 2025-11.pdf', path: '/Shared Documents/Ops', type: 'file', sizeBytes: 204800, checked: false },
  { id: 'f10', name: 'Pricing Model v3.xlsx', path: '/Shared Documents/Finance', type: 'file', sizeBytes: 163840, checked: false },
  { id: 'f11', name: 'Competitive Analysis.pptx', path: '/Shared Documents/Strategy', type: 'file', sizeBytes: 8388608, checked: false },
  { id: 'f12', name: 'API Documentation v4.md', path: '/Shared Documents/Eng', type: 'file', sizeBytes: 491520, checked: false },
  { id: 'f13', name: 'Brand Guidelines.pdf', path: '/Shared Documents/Marketing', type: 'file', sizeBytes: 12582912, checked: false },
  { id: 'f14', name: 'Security Policy 2026.pdf', path: '/Shared Documents/Legal', type: 'file', sizeBytes: 358400, checked: false },
  { id: 'f15', name: 'Interview Transcripts Q4.docx', path: '/Shared Documents/Research', type: 'file', sizeBytes: 61440, checked: false },
];

export const MOCK_AI_RESPONSES = [
  {
    query: 'default',
    content: "Based on your indexed documents, here's what I found. The Product Roadmap 2026 outlines three major initiatives for H1: the AI assistant rollout, the new data connector framework, and a revamped onboarding flow targeting enterprise accounts. The Q1 OKRs align with these, with a key result of achieving 85% onboarding completion within the first session.\n\nThe Engineering Handbook specifies that all new features must pass the security checklist before release, including ACL validation and audit logging.",
    confidence: 0.91,
    citations: ['Product Roadmap 2026.docx', 'Q1 OKRs.xlsx', 'Engineering Handbook.pdf'],
  },
  {
    query: 'security',
    content: "The Security Policy 2026 mandates AES-256 encryption for all OAuth tokens at rest. Session cookies must be HttpOnly, Secure, and SameSite=Strict. The ADR-001 Auth Strategy document confirms the decision to use Entra ID as the sole identity provider, delegating all MFA enforcement to the organisation's conditional access policies.",
    confidence: 0.88,
    citations: ['Security Policy 2026.pdf', 'ADR-001 Auth Strategy.md'],
  },
  {
    query: 'low-confidence',
    content: "I found partial information about this topic. The Incident Report mentions some related context, but the specific data you're asking about may not be in your currently indexed documents. I'd recommend adding the Finance team's Q4 reports to your workspace for a more complete answer.",
    confidence: 0.62,
    citations: ['Incident Report 2025-11.pdf'],
  },
];

export const MOCK_CHAT_ONBOARDING = [
  {
    role: 'ai',
    content: "Welcome to your Product Team workspace! I'm your ReN3 AI assistant. I can help you query, analyse, and generate outputs from your organisation's data.\n\nTo get started, connect a data source — try SharePoint or Jira using the **+ Add source** link in the left panel. Once your files are indexed, ask me anything.",
    confidence: 0,
    citations: [],
  },
];

export const WORKFLOWS = [
  { id: 'wf-1', name: 'Weekly Digest', status: 'Active', lastRun: '2h ago', lastRunStatus: 'success' },
  { id: 'wf-2', name: 'Jira → Summary', status: 'Active', lastRun: '1d ago', lastRunStatus: 'success' },
  { id: 'wf-3', name: 'Competitive Monitor', status: 'Paused', lastRun: '3d ago', lastRunStatus: 'partial' },
  { id: 'wf-4', name: 'Approval Notifier', status: 'Draft', lastRun: '—', lastRunStatus: 'idle' },
];

export const WORKFLOW_RUNS = [
  { id: 'run-1', runNum: '#47', trigger: 'Scheduled', status: 'success', duration: '2m 14s', ts: '2026-04-05 09:00' },
  { id: 'run-2', runNum: '#46', trigger: 'Scheduled', status: 'success', duration: '2m 08s', ts: '2026-04-04 09:00' },
  { id: 'run-3', runNum: '#45', trigger: 'Manual', status: 'partial', duration: '1m 45s', ts: '2026-04-03 14:22' },
  { id: 'run-4', runNum: '#44', trigger: 'Scheduled', status: 'failed', duration: '0m 38s', ts: '2026-04-02 09:00' },
];

export const RUN_STEPS = [
  { id: 's1', name: 'Jira Fetch', type: 'read', tool: 'jira.get_issues', duration: '1.2s', status: 'success', input: '{ "project": "PROD", "sprint": "current" }', output: '42 issues fetched' },
  { id: 's2', name: 'AI Summarise', type: 'ai', tool: 'claude.summarise', duration: '4.8s', status: 'success', confidence: 0.87, output: 'Sprint summary generated (823 tokens)' },
  { id: 's3', name: 'Format Report', type: 'ai', tool: 'claude.format_pdf', duration: '2.1s', status: 'success', output: 'PDF artifact created' },
  { id: 's4', name: 'Email Delivery', type: 'write', tool: 'outlook.send_email', duration: '0.4s', status: 'success', output: 'Sent to 8 recipients' },
];

export const WORKFLOW_NODES = [
  { id: 'n1', type: 'trigger', label: 'Schedule Trigger', tool: 'cron.weekly', x: 60, y: 160 },
  { id: 'n2', type: 'read', label: 'Jira Fetch', tool: 'jira.get_issues', x: 320, y: 160 },
  { id: 'n3', type: 'ai', label: 'AI Summarise', tool: 'claude.summarise', x: 580, y: 120 },
  { id: 'n4', type: 'condition', label: 'Confidence OK?', tool: 'threshold.check', x: 580, y: 280 },
  { id: 'n5', type: 'write', label: 'Send Report', tool: 'outlook.send_email', x: 840, y: 120 },
  { id: 'n6', type: 'write', label: 'Flag for Review', tool: 'slack.post_message', x: 840, y: 280 },
];

export const WORKFLOW_CONNECTIONS = [
  { from: 'n1', to: 'n2' },
  { from: 'n2', to: 'n3' },
  { from: 'n2', to: 'n4' },
  { from: 'n3', to: 'n5' },
  { from: 'n4', to: 'n6' },
];

export const AUDIT_EVENTS = [
  { id: 'ae1', ts: '2026-04-05 09:42', user: 'Jordan Lee', event: 'AUD-017 first_query', workspace: 'Product Team', ip: '10.0.1.42' },
  { id: 'ae2', ts: '2026-04-05 09:40', user: 'Jordan Lee', event: 'AUD-009 session_created', workspace: '—', ip: '10.0.1.42' },
  { id: 'ae3', ts: '2026-04-05 09:38', user: 'Jordan Lee', event: 'AUD-003 token_valid', workspace: '—', ip: '10.0.1.42' },
  { id: 'ae4', ts: '2026-04-05 08:15', user: 'Sam Rivera', event: 'AUD-015 ingestion_started', workspace: 'Engineering', ip: '10.0.1.15' },
  { id: 'ae5', ts: '2026-04-05 08:12', user: 'Sam Rivera', event: 'AUD-014 datasource_auth_success', workspace: 'Engineering', ip: '10.0.1.15' },
  { id: 'ae6', ts: '2026-04-04 17:30', user: 'Alex Chen', event: 'AUD-001 invite_issued', workspace: '—', ip: '10.0.1.5' },
  { id: 'ae7', ts: '2026-04-04 16:55', user: 'Alex Chen', event: 'AUD-007 role_assigned', workspace: 'Product Team', ip: '10.0.1.5' },
  { id: 'ae8', ts: '2026-04-04 14:20', user: 'Sam Rivera', event: 'AUD-012 workspace_joined', workspace: 'Customer Research', ip: '10.0.1.15' },
];

export const USERS_LIST = [
  { id: 'u1', name: 'Alex Chen', email: 'alex@contoso.com', role: 'TENANT_ADMIN', status: 'Active', lastLogin: '5m ago' },
  { id: 'u2', name: 'Sam Rivera', email: 'sam@contoso.com', role: 'WORKSPACE_ADMIN', status: 'Active', lastLogin: '2h ago' },
  { id: 'u3', name: 'Jordan Lee', email: 'jordan@contoso.com', role: 'WORKSPACE_USER', status: 'Active', lastLogin: '10m ago' },
  { id: 'u4', name: 'Morgan Kim', email: 'morgan@contoso.com', role: 'WORKSPACE_USER', status: 'Invited', lastLogin: '—' },
  { id: 'u5', name: 'Casey Brown', email: 'casey@contoso.com', role: 'WORKSPACE_USER', status: 'Active', lastLogin: '3d ago' },
];

export const MCP_SERVERS = [
  { id: 'm1', name: 'SharePoint Connector', type: 'Read/Write', auth: 'OAuth 2.0', tools: 8, lastUsed: '5m ago', status: 'connected' },
  { id: 'm2', name: 'Jira Integration', type: 'Read/Write', auth: 'OAuth 2.0', tools: 12, lastUsed: '1h ago', status: 'connected' },
  { id: 'm3', name: 'Salesforce CRM', type: 'Read', auth: 'API Key', tools: 6, lastUsed: '3d ago', status: 'connected' },
  { id: 'm4', name: 'Outlook Mailer', type: 'Write', auth: 'OAuth 2.0', tools: 3, lastUsed: '2h ago', status: 'connected' },
  { id: 'm5', name: 'Slack Notifier', type: 'Write', auth: 'Bot Token', tools: 4, lastUsed: '8h ago', status: 'error' },
];
