import os
import shutil
import docx
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_ALIGN_VERTICAL
from docx.oxml import OxmlElement, parse_xml
from docx.oxml.ns import nsdecls, qn

BASE_DOCX = r"docs/03-project-plan/C1SE18_ProjectPlan_GraphMind_Ver1.2.docx"
OUT_DOCX_C1SE18 = r"docs/reflection/C1SE18_REFLECTION_GraphMind_ver1.0.docx"
OUT_DOCX_TEMPLATE = r"docs/reflection/C2SE.27_REFLECTION_SmartMealVN_ver1.0.docx"

PRIMARY_COLOR = RGBColor(0x2E, 0x74, 0xB5) # #2E74B5
TEXT_COLOR = RGBColor(0x26, 0x26, 0x26)

def set_cell_background(cell, hex_color):
    tcPr = cell._tc.get_or_add_tcPr()
    shd = parse_xml(f'<w:shd {nsdecls("w")} w:fill="{hex_color}"/>')
    tcPr.append(shd)

def set_cell_margins(cell, top=100, bottom=100, left=150, right=150):
    tcPr = cell._tc.get_or_add_tcPr()
    tcMar = parse_xml(f'<w:tcMar {nsdecls("w")}><w:top w:w="{top}" w:type="dxa"/><w:bottom w:w="{bottom}" w:type="dxa"/><w:left w:w="{left}" w:type="dxa"/><w:right w:w="{right}" w:type="dxa"/></w:tcMar>')
    tcPr.append(tcMar)

def set_table_borders(table, color="D3D3D3"):
    tblPr = table._tbl.tblPr
    borders = parse_xml(f'<w:tblBorders {nsdecls("w")}><w:top w:val="single" w:sz="4" w:space="0" w:color="{color}"/><w:bottom w:val="single" w:sz="4" w:space="0" w:color="{color}"/><w:insideH w:val="single" w:sz="4" w:space="0" w:color="{color}"/><w:insideV w:val="none"/><w:left w:val="none"/><w:right w:val="none"/></w:tblBorders>')
    tblPr.append(borders)

def main():
    print(f"Loading base document: {BASE_DOCX}")
    doc = docx.Document(BASE_DOCX)
    body = doc._body._element

    # 1. Update Cover Page (paragraphs 0 to 26)
    # Paragraph 4 is PROJECT PLAN DOCUMENT
    for p in doc.paragraphs[:10]:
        if "PROJECT PLAN DOCUMENT" in p.text:
            p.text = "REFLECTION DOCUMENT"
            for r in p.runs:
                r.font.name = "Times New Roman"
                r.font.size = Pt(22)
                r.font.bold = True
        elif "Version:" in p.text:
            p.text = "Version: 1.0"
            for r in p.runs:
                r.font.name = "Times New Roman"
                r.font.size = Pt(13)
        elif "Date:" in p.text and ("November" in p.text or "Nov" in p.text):
            p.text = "Date: 26 November 2026"
            for r in p.runs:
                r.font.name = "Times New Roman"
                r.font.size = Pt(13)

    # 2. Update Table 1 (Document Information)
    t1 = doc.tables[1]
    if len(t1.rows) == 4:
        t1.add_row()
        t1.rows[4].cells[0].text = "Date"
        t1.rows[4].cells[1].text = "26 November 2026"
        t1.rows[4].cells[2].text = "File name"
        t1.rows[4].cells[3].text = "C1SE18_REFLECTION_GraphMind_ver1.0.docx"
        t1.rows[3].cells[0].text = "Referenced Documents"
        t1.rows[3].cells[1].merge(t1.rows[3].cells[3])

    # Row 0: Document Title
    t1.rows[0].cells[1].text = "Reflection Document"
    # Row 1: Author(s)
    t1.rows[1].cells[1].text = "Anh, Tran Thi Ngoc; Minh, Huynh Ngoc; Anh, Ha Hoang; Vu, Tran Viet Anh; Bao, Phan Anh"
    # Row 2: Role
    t1.rows[2].cells[1].text = "Scrum Master, Team Leader, Data Engineer, Fullstack Developer, Backend & Security Developer, QA Lead"
    # Row 3: Referenced Documents
    t1.rows[3].cells[1].text = (
        "C1SE18_Proposal_GraphMind_Ver1.2.docx;\n"
        "C1SE18_ProjectPlan_GraphMind_Ver1.2.docx;\n"
        "C1SE18_UserStory_GraphMind_Ver1.2.docx;\n"
        "C1SE18_ProductBacklog_GraphMind_Ver1.2.docx;\n"
        "C1SE18_SRS_GraphMind_Ver1.2.docx;\n"
        "C1SE18_DatabaseDesign_GraphMind_Ver1.2.docx;\n"
        "C1SE18_Architecture_GraphMind_Ver1.2.docx;\n"
        "C1SE18_TestPlan_GraphMind_Ver1.0.docx;\n"
        "C1SE18_USER_INTERFACE_DESIGN_GraphMind_ver1.0.docx (November 2026)"
    )
    # Row 4: Date & File name
    t1.rows[4].cells[1].text = "26 November 2026"
    t1.rows[4].cells[3].text = "C1SE18_REFLECTION_GraphMind_ver1.0.docx"

    # Ensure Times New Roman font for Table 1
    for row in t1.rows:
        for cell in row.cells:
            for p in cell.paragraphs:
                for r in p.runs:
                    r.font.name = "Times New Roman"
                    r.font.size = Pt(10)

    # 3. Add Revision History Table right after Table 2
    # Table 2 is approvals. Let's find index of Table 2 in body.
    t2_elem = doc.tables[2]._tbl
    t2_idx = body.index(t2_elem)
    
    # We will remove everything after Table 2 (and its following spacing) up to the end of document!
    # Let's find the elements after Table 2
    elements_to_remove = body[t2_idx + 1:]
    for elem in elements_to_remove:
        body.remove(elem)

    # Now add Revision History Header
    p_rev_hdr = doc.add_paragraph()
    p_rev_hdr.paragraph_format.space_before = Pt(18)
    p_rev_hdr.paragraph_format.space_after = Pt(6)
    r_rev = p_rev_hdr.add_run("REVISION HISTORY")
    r_rev.font.name = "Times New Roman"
    r_rev.font.size = Pt(13)
    r_rev.font.bold = True

    # Add Revision History Table
    table_rev = doc.add_table(rows=2, cols=4)
    table_rev.alignment = WD_TABLE_ALIGNMENT.CENTER
    set_table_borders(table_rev)

    headers = ["Version", "Date", "Comments", "Author"]
    for i, h in enumerate(headers):
        cell = table_rev.rows[0].cells[i]
        cell.text = h
        set_cell_background(cell, "2E74B5")
        set_cell_margins(cell, top=120, bottom=120, left=150, right=150)
        p = cell.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        for r in p.runs:
            r.font.name = "Times New Roman"
            r.font.size = Pt(10.5)
            r.font.bold = True
            r.font.color.rgb = RGBColor(0xFF, 0xFF, 0xFF)

    rev_row = table_rev.rows[1]
    rev_data = ["1.0", "26 Nov 2026", "Initial release of Capstone Project 1 Reflection Document for GraphMind platform", "C1SE.18 Research Team"]
    col_widths = [Inches(1.0), Inches(1.3), Inches(3.2), Inches(1.5)]
    for i, val in enumerate(rev_data):
        cell = rev_row.cells[i]
        cell.text = val
        cell.width = col_widths[i]
        set_cell_margins(cell, top=100, bottom=100, left=150, right=150)
        p = cell.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER if i in [0, 1] else WD_ALIGN_PARAGRAPH.LEFT
        for r in p.runs:
            r.font.name = "Times New Roman"
            r.font.size = Pt(10)

    # Page break after Revision History
    p_pb1 = doc.add_paragraph()
    p_pb1.paragraph_format.space_after = Pt(0)
    p_pb1.add_run().add_break(docx.enum.text.WD_BREAK.PAGE)

    # 4. Table of Contents
    p_toc_hdr = doc.add_paragraph()
    p_toc_hdr.paragraph_format.space_before = Pt(12)
    p_toc_hdr.paragraph_format.space_after = Pt(14)
    p_toc_hdr.alignment = WD_ALIGN_PARAGRAPH.LEFT
    r_toc = p_toc_hdr.add_run("TABLE OF CONTENTS")
    r_toc.font.name = "Times New Roman"
    r_toc.font.size = Pt(16)
    r_toc.font.bold = True
    r_toc.font.color.rgb = PRIMARY_COLOR

    toc_items = [
        ("1. Introduction", "3", 1),
        ("2. Evaluation", "3", 1),
        ("2.1. What challenges did you face while completing this project?", "3", 2),
        ("2.2. How to join the process of the project?", "5", 2),
        ("2.2.1. Adopting the Scrum Framework", "5", 3),
        ("2.2.2. Roles, Responsibilities and Technical Support", "6", 3),
        ("2.2.3. Communication and Iterative Work Cycle", "7", 3),
        ("2.2.4. Technology Research and Application", "8", 3),
        ("2.3. What did I learn?", "9", 2),
        ("2.3.1. Specialized Knowledge and Process", "9", 3),
        ("2.3.2. New Technology", "10", 3),
        ("2.3.3. Teamwork Skills", "11", 3),
        ("2.3.4. Management Skills", "12", 3),
        ("2.4. Experience", "13", 2),
        ("2.5. What part of the project did you do your best work on?", "14", 2),
        ("2.5.1. Sprint Planning Activities", "14", 3),
        ("2.5.2. Offline Working with Members (Team Cohesion)", "15", 3),
        ("2.5.3. Sprint Retrospective", "15", 3),
        ("2.6. What is the least interesting part of this project?", "16", 2),
        ("2.7. What needs to be improved to make the project team work best?", "17", 2),
        ("2.8. How could you/your mentor(s) change this project to make it better next time?", "18", 2),
    ]

    for title, page_no, level in toc_items:
        p_toc = doc.add_paragraph()
        p_toc.paragraph_format.space_before = Pt(2)
        p_toc.paragraph_format.space_after = Pt(3)
        if level == 1:
            p_toc.paragraph_format.left_indent = Inches(0)
            r1 = p_toc.add_run(title)
            r1.font.name = "Times New Roman"
            r1.font.size = Pt(11.5)
            r1.font.bold = True
            r1.font.color.rgb = PRIMARY_COLOR
            r2 = p_toc.add_run(f"\t{page_no}")
            r2.font.name = "Times New Roman"
            r2.font.size = Pt(11)
            r2.font.bold = True
        elif level == 2:
            p_toc.paragraph_format.left_indent = Inches(0.25)
            r1 = p_toc.add_run(title)
            r1.font.name = "Times New Roman"
            r1.font.size = Pt(11)
            r1.font.bold = True
            r2 = p_toc.add_run(f"\t{page_no}")
            r2.font.name = "Times New Roman"
            r2.font.size = Pt(11)
        else:
            p_toc.paragraph_format.left_indent = Inches(0.5)
            r1 = p_toc.add_run(title)
            r1.font.name = "Times New Roman"
            r1.font.size = Pt(10.5)
            r2 = p_toc.add_run(f"\t{page_no}")
            r2.font.name = "Times New Roman"
            r2.font.size = Pt(10.5)

    # Page break after Table of Contents
    p_pb2 = doc.add_paragraph()
    p_pb2.paragraph_format.space_after = Pt(0)
    p_pb2.add_run().add_break(docx.enum.text.WD_BREAK.PAGE)

    # Helper functions for adding content
    def add_h1(text):
        p = doc.add_paragraph(style='Heading 1')
        p.paragraph_format.space_before = Pt(18)
        p.paragraph_format.space_after = Pt(8)
        p.paragraph_format.keep_with_next = True
        r = p.add_run(text)
        r.font.name = "Times New Roman"
        r.font.size = Pt(16)
        r.font.bold = True
        r.font.color.rgb = PRIMARY_COLOR
        return p

    def add_h2(text):
        p = doc.add_paragraph(style='Heading 2')
        p.paragraph_format.space_before = Pt(14)
        p.paragraph_format.space_after = Pt(6)
        p.paragraph_format.keep_with_next = True
        r = p.add_run(text)
        r.font.name = "Times New Roman"
        r.font.size = Pt(13.5)
        r.font.bold = True
        r.font.color.rgb = PRIMARY_COLOR
        return p

    def add_h3(text):
        p = doc.add_paragraph(style='Heading 3')
        p.paragraph_format.space_before = Pt(10)
        p.paragraph_format.space_after = Pt(4)
        p.paragraph_format.keep_with_next = True
        r = p.add_run(text)
        r.font.name = "Times New Roman"
        r.font.size = Pt(12)
        r.font.bold = True
        r.font.color.rgb = PRIMARY_COLOR
        return p

    def add_p(text, bold_prefix=None):
        p = doc.add_paragraph()
        p.paragraph_format.space_before = Pt(0)
        p.paragraph_format.space_after = Pt(6)
        p.paragraph_format.line_spacing = 1.15
        p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
        if bold_prefix:
            r_pre = p.add_run(bold_prefix + " ")
            r_pre.font.name = "Times New Roman"
            r_pre.font.size = Pt(12)
            r_pre.font.bold = True
            r_pre.font.color.rgb = TEXT_COLOR
        r_text = p.add_run(text)
        r_text.font.name = "Times New Roman"
        r_text.font.size = Pt(12)
        r_text.font.color.rgb = TEXT_COLOR
        return p

    def add_bullet(lead_bold, body_text):
        p = doc.add_paragraph()
        p.paragraph_format.space_before = Pt(2)
        p.paragraph_format.space_after = Pt(4)
        p.paragraph_format.line_spacing = 1.15
        p.paragraph_format.left_indent = Inches(0.3)
        p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
        r_sym = p.add_run("•  ")
        r_sym.font.name = "Times New Roman"
        r_sym.font.size = Pt(11.5)
        r_sym.font.color.rgb = RGBColor(0x2E, 0x74, 0xB5)
        if lead_bold:
            r_b = p.add_run(lead_bold + ": ")
            r_b.font.name = "Times New Roman"
            r_b.font.size = Pt(11.5)
            r_b.font.bold = True
            r_b.font.color.rgb = TEXT_COLOR
        r_t = p.add_run(body_text)
        r_t.font.name = "Times New Roman"
        r_t.font.size = Pt(11.5)
        r_t.font.color.rgb = TEXT_COLOR
        return p

    # =========================================================================
    # SECTION 1. INTRODUCTION
    # =========================================================================
    add_h1("1. Introduction")
    add_p(
        "The Enterprise Knowledge Management Platform for SME Decision Support — \"GraphMind\" (EKMP) is a specialized, production-ready AI software platform designed to resolve institutional knowledge silos, information fragmentation, and decision-making bottlenecks in Small and Medium-Sized Enterprises (SMEs). In modern enterprise operations, mission-critical knowledge is distributed heterogeneously across unstructured text documents (such as legal commercial agreements, non-disclosure contracts, procurement terms, standard operating procedures (SOPs), and compliance policies) and structured relational enterprise databases (such as ERP transactional sales orders, product inventories, and vendor records). Conventional Retrieval-Augmented Generation (naive Vector RAG) architectures frequently fail in enterprise environments because flat vector similarity searches cannot capture multi-hop entity relationships, lack global contextual reasoning, and suffer from unpredictable hallucination rates on complex relational inquiries."
    )
    add_p(
        "To decisively overcome these operational and technical limitations, the GraphMind platform introduces an enterprise-grade Hybrid GraphRAG architecture that seamlessly unifies three foundational technologies: a property Knowledge Graph powered by Neo4j (modeling over 55,000 real-world business nodes and multi-hop relationships across departments, companies, contracts, clauses, products, and sales orders), a high-performance Vector Database powered by Qdrant (storing dense 384-dimensional cosine embeddings generated by the all-MiniLM-L6-v2 model), and a localized, fine-tuned open-source Large Language Model (Qwen2.5-7B-Instruct fine-tuned using LoRA/PEFT on a curated 509 ChatML Q&A dataset via Unsloth, quantized into GGUF Q4_K_M for offline inference on port 11434 via Ollama). These components are fused using the Reciprocal Rank Fusion (RRF, k=60) algorithm with strict Citation Grounding, ensuring that every insight presented to corporate executives is backed by verifiable document clauses or concrete transactional records."
    )
    add_p(
        "The objective of Capstone Project 1 for team C1SE.18 is to research, design, develop, test, and empirically evaluate a complete, secure, enterprise-grade AI knowledge management platform across six integrated functional modules: Module 1 (Data Source & Sync Management with AEGIS Local File Watcher), Module 2 (Knowledge Management & Interactive Graph Editor), Module 3 (Hybrid AI Copilot & Citation Viewer), Module 4 (Decision Support, Executive Briefing & Smart Risk Center), Module 5 (Enterprise Multi-facet Search), and Module 6 (System Admin, Single Active Session, 3-Step Email OTP Recovery, and Granular Dynamic RBAC Matrix). The project was planned, executed, and validated over a 13-week lifecycle (September 01, 2026 to December 01, 2026) adhering strictly to the Agile Scrum framework across four development Sprints."
    )

    # =========================================================================
    # SECTION 2. EVALUATION
    # =========================================================================
    add_h1("2. Evaluation")

    add_h2("2.1. What challenges did you face while completing this project?")
    add_p(
        "During the 13-week lifecycle of developing and evaluating the GraphMind platform, the C1SE.18 research team encountered significant technical, infrastructural, and procedural challenges that required rigorous engineering mitigations:"
    )

    add_bullet(
        "Heterogeneous Multi-Source Knowledge Modeling & Fusion",
        "The platform required synthesizing completely distinct data modalities: an unstructured corpus of 509 legal contracts from the CUAD dataset (rich in complex legal clauses, liability caps, and termination agreements in PDF/DOCX formats) and a large-scale relational ERP dataset from AdventureWorks (comprising over 55,000 entities including products, sales orders, customers, and financial line items). Unifying these into a coherent knowledge graph without semantic collision or data duplication was a major challenge. The team mitigated this by designing a multi-layer schema mapping pipeline: regex and LayoutLMv3-based heuristic clause extractors for contract documents, combined with automated graph ingestion scripts (ingest_adventureworks_graph.py) that populated Neo4j with strictly constrained unique identifiers and bidirectional relationships (BELONGS_TO_DEPT, PARTY_TO, CONTAINS_CLAUSE, PLACED_ORDER, CONTAINS_PRODUCT). Furthermore, Controlled Synthetic Linking was introduced to bridge enterprise customer profiles with signed commercial agreements."
    )
    add_bullet(
        "Hardware-Constrained LLM Fine-Tuning & Quantization",
        "The research team had access to limited computational resources, specifically a single NVIDIA Tesla T4 GPU with 16 GB VRAM on Kaggle environments. Attempting full fine-tuning of a 7-billion-parameter model on enterprise text resulted in immediate CUDA Out-Of-Memory (OOM) failures and slow convergence. To resolve this, the team adopted Parameter-Efficient Fine-Tuning (PEFT) with Low-Rank Adaptation (LoRA, rank r=16, alpha=32) combined with 4-bit NormalFloat (NF4) quantization via the Unsloth library. The team curated an exact dataset of 509 ChatML Q&A pairs specifically balanced for single-hop, 2-hop, and cross-source reasoning, achieving a 0.82 loss convergence within 3 training epochs. The trained adapter was merged and quantized into GGUF Q4_K_M format, enabling local, low-latency CPU/GPU execution via Ollama on port 11434 with zero recurring cloud API token fees."
    )
    add_bullet(
        "Pipeline Concurrency, Idempotency, and Data Race Conditions",
        "In a live enterprise environment, files can be dropped concurrently into local watched directories or uploaded via the Web Dashboard, creating severe risks of race conditions, duplicate vector embeddings in Qdrant, split-brain graph states, and orphaned nodes in Neo4j. The team mitigated this by implementing a Two-Tier In-Memory Lock (Storage Path Lock and Document ID Lock) using a global threading mutex. Every file upload undergoes strict SHA-256 content hash verification against existing database entries. Furthermore, the team engineered a formal Compare-And-Swap (CAS) state machine (STAGING -> STAGED -> GRAPH_INDEXED -> PREPARING_ACTIVATION -> SYNCED -> TERMINAL_SYNCED), guaranteeing that Neo4j durable staging journals are committed before vector points are staged in Qdrant, with automated rollback on intermediate failures."
    )
    add_bullet(
        "Natural Language to Cypher Security Vulnerabilities (Cypher Injection)",
        "Allowing natural language inputs to dynamically generate Cypher queries for Neo4j execution presented an extreme security vulnerability. Malicious prompts or hallucinated LLM outputs could generate mutating Cypher statements (such as DELETE, DETACH, MERGE, SET, or DROP), risking complete database corruption or bypassing department-level data boundaries. To address this, the team constructed a robust, AST-level and regex-enforced Read-Only Cypher Guard that automatically intercepts and rejects any mutating Cypher clause. In addition, dynamic Department Scope RBAC filtering was embedded into the generated Cypher WHERE clauses, ensuring that users in Sales cannot query Legal or IT subgraphs unless explicitly authorized."
    )
    add_bullet(
        "Response Latency and High-Concurrency Load Scalability",
        "Orchestrating vector similarity retrieval, graph traversal, prompt contextualization, and LLM token generation within an interactive enterprise web dashboard posed strict latency challenges. Initial unoptimized queries exceeded 8 seconds. The team mitigated this by creating composite uniqueness constraints and b-tree indexes on Neo4j nodes (Product, Customer, SalesOrder, Document, Clause), pre-computing embedding vectors, caching dashboard KPIs using in-memory TTL buffers, and optimizing FastAPI asynchronous endpoints. The resulting system was validated under a 150-Virtual-User (150 VU) Locust load test, achieving a peak throughput of 52.8 requests/second with a 99.4% success rate and an average response time of 1.84 seconds."
    )
    add_bullet(
        "Extensive Academic Documentation Suite and Sprint Deadlines",
        "Meeting the rigorous documentation standards of Capstone Project 1 required compiling 10 comprehensive academic deliverables (Proposal, Project Plan, User Stories, Product Backlog, SRS, Database Design, Architecture, Test Plan, E2E Audit, and UI Design), totaling hundreds of pages of technical specifications, UML/ERD diagrams, and 90+ test cases across four Sprints. The team managed this by establishing dedicated documentation backlog items in Jira C1SE18, conducting continuous documentation audits, and aligning document specifications with working software after each sprint review."
    )

    add_h2("2.2. How to join the process of the project?")
    add_p(
        "The process of organizing, developing, and validating the GraphMind platform strictly followed the Agile Scrum framework, adapted for a high-intensity, five-member capstone research team working under university academic deadlines."
    )

    add_h3("2.2.1. Adopting the Scrum Framework")
    add_p(
        "The project was executed over a 13-week period from September 01, 2026 to December 01, 2026. This duration was divided into four sequential Sprints designed to progressively build and validate working increments of the Minimum Viable Product (MVP) and the AI research track:"
    )
    add_bullet(
        "Sprint 1 (3 weeks: 01/09/2026 – 22/09/2026) — Foundation & Security Core",
        "Focus on system architecture definition, requirements gathering, database setup (PostgreSQL, Neo4j, Qdrant in Docker), Module 6 Authentication (JWT login, register, 3-step forgot password), Module 4 Home Dashboard, and the foundational Data Ingestion Pipeline."
    )
    add_bullet(
        "Sprint 2 (4 weeks: 23/09/2026 – 20/10/2026) — Knowledge Core & Governance",
        "Development of Module 2 Knowledge Base & Explorer, Module 6 Granular Dynamic RBAC Matrix (Department and Data Scope), Email OTP service, Module 3 GraphRAG AI Copilot MVP, and the curation of the 509 ChatML Q&A fine-tuning dataset."
    )
    add_bullet(
        "Sprint 3 (3 weeks: 21/10/2026 – 10/11/2026) — Hybrid Retrieval & Edge Sync",
        "Implementation of Module 5 & 3 Hybrid Query Engine fusing Neo4j and Qdrant via RRF (k=60), Read-Only Cypher Guard, Citation Grounding, Module 1 AEGIS Local Agent & Sync API with Emergency Kill Switch, Knowledge Editor & SOP Composer, and Qwen2.5-7B LoRA fine-tuning on Kaggle T4."
    )
    add_bullet(
        "Sprint 4 (3 weeks: 11/11/2026 – 01/12/2026) — Decision Intelligence, Benchmark & Delivery",
        "Integration of Module 4 Executive Decision Dashboard, Smart Risk & Alert Center, Shift Handover Reports with AI Daily Executive Briefing, Module 6 Admin Analytics & Audit Logs, execution of the 100-Question Ground-Truth Benchmark, Locust 150-VU Load Testing, End-to-End Test Suite, and final academic defense preparation."
    )

    add_h3("2.2.2. Roles, Responsibilities and Technical Support")
    add_p("Key Roles:")
    add_bullet(
        "Scrum Master & Team Leader",
        "Anh, Tran Thi Ngoc, who leads the team, ensures the integrity of the Scrum framework, coordinates sprint backlogs, and facilitates efforts to resolve impediments."
    )
    add_bullet(
        "Data Engineer / AI & Backend Developer",
        "Minh, Huynh Ngoc, who designs the knowledge base, manages Qdrant vector indexing, and implements document preview and query calibration."
    )
    add_bullet(
        "Fullstack Engineer",
        "Anh, Ha Hoang, who develops authentication, document upload workflows, and multi-facet enterprise search."
    )
    add_bullet(
        "Backend & Infrastructure Developer",
        "Vu, Tran Viet Anh, who designs the system architecture, leads the FastAPI backend, and architects the Hybrid GraphRAG and NL2Cypher engine."
    )
    add_bullet(
        "Frontend Engineer / QA & Testing Lead",
        "Bao, Phan Anh, who oversees local agent sync dispatch, automated test suites, and Locust load testing."
    )
    add_bullet(
        "Developer/Coder",
        "All members participate in coding, testing, fixing errors, and analyzing functions."
    )
    add_bullet(
        "Reviewer and Analyzer",
        "All members are involved in gathering user stories and reviewing documents."
    )
    add_bullet(
        "Supervisor / Mentor",
        "PhD Tran, Kim Sanh, who guides the process, reviews sprint deliverables, and monitors all team activities."
    )
    add_p(
        "The team utilized the strengths of each member and engaged in discussions to exchange difficulties encountered and find the best solutions. In each Sprint, all members support each other for technical issues.",
        bold_prefix="Strength Utilization:"
    )

    add_h3("2.2.3. Communication and Iterative Work Cycle")
    add_p(
        "Communication was treated as the primary determinant of project velocity and team solidarity. The team established a disciplined iterative work cycle:"
    )
    add_bullet(
        "Sprint Planning & Planning Poker",
        "Conducted at the start of each Sprint to review Product Backlog items, clarify user acceptance criteria, estimate story points using Planning Poker, and commit to Sprint Backlog items on Jira board C1SE18."
    )
    add_bullet(
        "Daily Scrum Meetings",
        "Held every morning (15 minutes) online or offline to synchronize on: (1) what was accomplished yesterday, (2) what will be completed today, and (3) any architectural or technical blockers requiring immediate peer assistance."
    )
    add_bullet(
        "Sprint Review & Live Demonstration",
        "Held at the conclusion of each Sprint with the Mentor (Product Owner) to demonstrate working software increments in local staging environments, collect critical feedback, and adapt backlog priorities for the upcoming cycle."
    )
    add_bullet(
        "Sprint Retrospectives",
        "Conducted at the end of each Sprint (Sprint 1 on 22/09, Sprint 2 on 20/10, Sprint 3 on 10/11, Sprint 4 on 26/11) to evaluate process adherence, identify technical bottlenecks, and formulate actionable improvement rules for subsequent sprints."
    )

    add_h3("2.2.4. Technology Research and Application")
    add_p(
        "The team conducted extensive research into state-of-the-art enterprise software patterns, adopting a modern, robust, and cost-efficient technology stack:"
    )
    add_bullet(
        "Knowledge Graph & Semantic Layer",
        "Neo4j 5.18 Community Edition utilizing the Cypher query language and APOC library, enabling sub-graph pattern matching, multi-hop relationship reasoning, and rich ontology queries."
    )
    add_bullet(
        "Vector Search Engine",
        "Qdrant 1.8.2 utilizing HNSW indexing with cosine distance and payload metadata filtering, generating deterministic physical point IDs and supporting atomic activation transitions."
    )
    add_bullet(
        "Relational & Transactional Database",
        "PostgreSQL 16 with asyncpg, SQLAlchemy 2.0 AsyncSession, and Alembic database migrations, managing users, roles, RBAC access matrices, upload approval queues, and immutable audit logs."
    )
    add_bullet(
        "Backend Application Services",
        "FastAPI (Python 3.11/3.14) providing asynchronous RESTful APIs, Pydantic v2 data validation, JWT OAuth2 token handling, streaming Server-Sent Events (SSE) for file watcher updates, and Docker Compose orchestration."
    )
    add_bullet(
        "Frontend Single Page Application",
        "React 18 with Vite 5, Tailwind CSS with the custom Soft UI Evolution design system, Lucide icons, D3-force physical simulation for dynamic graph visualization, and docx-preview for in-browser Word rendering."
    )
    add_bullet(
        "AI Research & Local Inference",
        "Unsloth library for 4-bit LoRA fine-tuning of Qwen2.5-7B-Instruct, Hugging Face transformers, bitsandbytes, and Ollama serving quantized GGUF Q4_K_M weights locally on port 11434."
    )

    # =========================================================================
    # SECTION 2.3. WHAT DID I LEARN?
    # =========================================================================
    add_h2("2.3. What did I learn?")
    add_p(
        "Through the end-to-end execution of the GraphMind capstone project, every team member achieved profound technical, procedural, and interpersonal growth across four key dimensions:"
    )

    add_h3("2.3.1. Specialized Knowledge and Process")
    add_p(
        "The team developed deep expertise in Enterprise Knowledge Management (EKM) and GraphRAG architectures. We learned that naive RAG systems relying solely on vector similarity are fundamentally unsuited for complex enterprise decision-making because vector databases cannot infer multi-hop corporate connections (such as identifying which vendor supplied a part that caused a warranty breach across multiple purchase contracts). We mastered the mathematical formulation of Reciprocal Rank Fusion (RRF) and learned how to properly ground LLM responses with traceable source citations. Furthermore, we gained firsthand experience with the full Scrum lifecycle, understanding how disciplined sprint iterations transform ambiguous research concepts into robust, verified software increments."
    )

    add_h3("2.3.2. New Technology")
    add_p(
        "Prior to this project, team members had limited exposure to graph databases and local LLM fine-tuning. Over 13 weeks, we mastered:"
    )
    add_bullet(
        "Graph Engineering",
        "Designing property graph ontologies, writing complex multi-hop Cypher queries, managing database constraints, and executing APOC procedures in Neo4j."
    )
    add_bullet(
        "Vector Database Administration",
        "Configuring HNSW vector indexes in Qdrant, managing point payloads, generating deterministic UUIDv5 logical point keys, and performing CAS payload status updates."
    )
    add_bullet(
        "Fine-Tuning & Quantization",
        "Executing Parameter-Efficient Fine-Tuning (PEFT/LoRA) using Unsloth on Kaggle GPU environments, structuring ChatML multi-turn conversational datasets, evaluating training loss curves, and quantizing weights to GGUF Q4_K_M for deployment."
    )
    add_bullet(
        "Enterprise Fullstack Architecture",
        "Developing high-concurrency async Python services with FastAPI, structuring modular React 18 applications with Vite, creating reactive SVG graph visualizers with D3-force, and orchestrating multi-container Docker environments."
    )

    add_h3("2.3.3. Teamwork Skills")
    add_p(
        "Teamwork transformed from simple task sharing into genuine cross-functional collaboration. We learned how to manage complex Git workflows (feature branching, rebase merges, pull request reviews, and automated CI pipelines) across five developers working simultaneously. We developed high empathy and constructive communication, learning how to give and receive technical critiques during sprint retrospectives without personal defensiveness. Pair programming sessions proved invaluable for debugging cross-tier issues, such as resolving CORS discrepancies and synchronizing PostgreSQL session lifecycles with FastAPI background tasks."
    )

    add_h3("2.3.4. Management Skills")
    add_p(
        "As engineering students, we gained critical project management skills. We learned how to decompose large, abstract epics (such as 'Hybrid Query Engine') into discrete, testable Jira user stories with precise acceptance criteria. We learned the art of realistic estimation through Planning Poker, tracking team velocity, managing burndown charts, and actively managing technical risks before they materialized into critical sprint blockers."
    )

    # =========================================================================
    # SECTION 2.4. EXPERIENCE
    # =========================================================================
    add_h2("2.4. Experience")
    add_p(
        "The experience of building GraphMind was a transformative journey from academic textbook theory to real-world software engineering reality. The most impactful insight gained by the team is that the AI model represents only 20% of an enterprise AI solution—the remaining 80% consists of data ingestion reliability, data validation gates, concurrency protection, access control security, audit logging, and intuitive user interface design."
    )
    add_p(
        "We experienced the immense power of empirical evaluation over subjective assumptions. In early sprints, we assumed that fine-tuning alone would make the AI accurately answer questions. However, running our rigorous 100-question ground-truth benchmark revealed that without the structured Knowledge Graph and strict Citation Grounding, fine-tuned models still suffer from subtle hallucinations on numerical figures and dates. Seeing Hybrid GraphRAG dramatically reduce hallucinations and achieve 94% answer correctness on multi-hop questions provided our team with deep intellectual satisfaction and validated our architectural decisions."
    )
    add_p(
        "Furthermore, managing a 13-week capstone project under intense academic scrutiny taught us professional resilience, time management, and the value of rigorous software testing. Surviving complex merge conflicts, database deadlocks, and load testing failures forged a cohesive, mature team capable of engineering production-grade software."
    )

    # =========================================================================
    # SECTION 2.5. WHAT PART OF THE PROJECT DID YOU DO YOUR BEST WORK ON?
    # =========================================================================
    add_h2("2.5. What part of the project did you do your best work on?")
    add_p(
        "Across the four development cycles, the C1SE.18 team demonstrated exceptional engineering competence and dedication in three core activities:"
    )

    add_h3("2.5.1. Sprint Planning Activities")
    add_p(
        "The team achieved its highest level of organizational discipline during Sprint Planning sessions. Rather than creating vague or oversized tasks, the team meticulously decomposed each epic into granular, verifiable User Stories on Jira board C1SE18 (spanning C1SE18-6 through C1SE18-74). Each task was assigned explicit Definition of Done (DoD) criteria, test cases, and story points calibrated through Planning Poker. This upfront investment ensured that throughout all four Sprints, development proceeded with minimal scope ambiguity, zero missed sprint deadlines, and clear traceability between the SRS, Architecture, and implementation code."
    )

    add_h3("2.5.2. Offline Working with Members (Team Cohesion)")
    add_p(
        "In-person, face-to-face collaboration was the greatest catalyst for technical breakthroughs in the GraphMind project. The team scheduled weekly offline working sessions at university computer labs and collaborative workspaces. These direct sessions allowed instant whiteboarding of complex data pipelines, immediate resolution of integration bugs between frontend state and backend APIs, and collaborative testing of the Neo4j-Qdrant RRF fusion logic. The high team cohesion, mutual trust, and positive morale built during these offline sessions eliminated communication friction and kept the team energized throughout difficult development phases."
    )

    add_h3("2.5.3. Sprint Retrospective")
    add_p(
        "The retrospective process served as the team's engine of continuous technical and operational improvement. At the end of each Sprint (Sprint 1 on September 22, Sprint 2 on October 20, Sprint 3 on November 10, and Sprint 4 on November 26), the team held candid, structured retrospective meetings. Members openly evaluated what went well, what failed, and what processes needed enhancement. Concrete action items were adopted immediately: for example, after observing manual testing delays in Sprint 2, the team committed to automated testing in Sprint 3, resulting in comprehensive Pytest, Playwright, and Locust suites that streamlined final delivery."
    )

    # =========================================================================
    # SECTION 2.6. WHAT IS THE LEAST INTERESTING PART OF THIS PROJECT?
    # =========================================================================
    add_h2("2.6. What is the least interesting part of this project?")
    add_p(
        "While building the intelligent AI Copilot and Knowledge Graph was intellectually stimulating, several essential aspects of the project were tedious, repetitive, and administrative:"
    )
    add_bullet(
        "Data Cleansing and Format Sanitization",
        "Pre-processing hundreds of real-world legal PDF agreements from the CUAD dataset required handling broken text encodings, malformed PDF stream headers, non-standard XML namespaces in legacy DOCX files, and corrupted tabular layouts in CSVs. Writing repetitive regex filters and fallback parsers was tedious but unavoidable for pipeline stability."
    )
    add_bullet(
        "Dataset Annotation and ChatML Formatting",
        "Manually auditing, formatting, and verifying 509 ChatML Q&A prompt-response pairs to ensure zero data contamination and exact ground-truth alignment was an exhaustive, repetitive manual task."
    )
    add_bullet(
        "Extensive Academic Documentation Formatting",
        "Compiling, formatting, and synchronizing 10 formal academic deliverables (totaling over 200 pages) with strict font, margin, table, and diagram placement requirements consumed significant engineering time that the team would have preferred to spend on code optimization and feature enhancement."
    )

    # =========================================================================
    # SECTION 2.7. WHAT NEEDS TO BE IMPROVED TO MAKE THE PROJECT TEAM WORK BEST?
    # =========================================================================
    add_h2("2.7. What needs to be improved to make the project team work best?")
    add_p(
        "To optimize future engineering teamwork and project execution, the team identified the following key areas for structural improvement:"
    )
    add_bullet(
        "Earlier End-to-End Automated Testing Integration",
        "In Sprints 1 and 2, testing relied primarily on unit tests and manual API verification via Swagger UI. Full automated regression suites and Playwright UI tests were not introduced until Sprint 3 and 4. Integrating automated end-to-end testing from Day 1 of Sprint 1 would have caught cross-module interface discrepancies much earlier."
    )
    add_bullet(
        "Proactive Calendar Buffering for Academic Exams",
        "During Sprint 2 and early Sprint 3, university midterm examinations and academic milestones coincided with major feature deadlines, creating intense workload spikes. Future sprint planning should incorporate formal academic calendar buffers and adjust velocity expectations during exam weeks."
    )
    add_bullet(
        "Standardized Development Environments Across All Operating Systems",
        "Subtle pathing, line ending (CRLF vs. LF), and Docker networking differences between Windows host environments and Linux containers caused occasional local setup friction. Implementing strict dev-container configurations from the project outset would eliminate environment discrepancies entirely."
    )

    # =========================================================================
    # SECTION 2.8. HOW COULD YOU/YOUR MENTOR(S) CHANGE THIS PROJECT TO MAKE IT BETTER NEXT TIME?
    # =========================================================================
    add_h2("2.8. How could you/your mentor(s) change this project to make it better next time?")
    add_p(
        "To elevate the project to an even higher standard in future iterations, the team and project mentors could implement several strategic enhancements:"
    )
    add_bullet(
        "Early Engagement with Real SME Industry Stakeholders",
        "Engaging real-world small business managers, legal counsels, and procurement officers during Sprint 2 to observe their daily knowledge retrieval habits would provide invaluable early user feedback, allowing the team to tailor UI workflows and decision-support metrics to real enterprise personas before final release."
    )
    add_bullet(
        "Access to Scaled Multi-GPU Cloud Infrastructure",
        "While fine-tuning a 7B model using LoRA on Kaggle's single T4 GPU was successful, having access to institutional cloud GPU clusters (such as NVIDIA A100 or H100) would enable fine-tuning larger foundation models (such as Qwen2.5-14B or 32B) and exploring full-parameter instruction tuning with broader context windows."
    )
    add_bullet(
        "Incorporation of Multi-Modal Document OCR from Sprint 1",
        "Many SMEs deal with scanned paper invoices, physical receipts, and low-quality document photocopies. Integrating specialized Vietnamese OCR engines (such as VietOCR or Tesseract with LayoutLM) into the foundational data sync pipeline would allow the platform to ingest non-digitized enterprise archives natively."
    )
    add_bullet(
        "Continuous Mentor Architectural Checkpoints",
        "Maintaining a bi-weekly scheduled architectural checkpoint with project mentors to specifically critique emerging AI paradigms (such as Agentic Workflow orchestration and GraphRAG evaluation benchmarks) provides early validation that accelerates research breakthroughs and eliminates late-stage refactoring."
    )

    # Save to both target locations
    os.makedirs(os.path.dirname(OUT_DOCX_C1SE18), exist_ok=True)

    print(f"Updating template document copy at: {OUT_DOCX_TEMPLATE}")
    doc.save(OUT_DOCX_TEMPLATE)

    print(f"Saving generated document to: {OUT_DOCX_C1SE18}")
    saved_primary = False
    try:
        doc.save(OUT_DOCX_C1SE18)
        saved_primary = True
        print(f"SUCCESS: Saved to {OUT_DOCX_C1SE18}")
    except PermissionError:
        backup_path = OUT_DOCX_C1SE18.replace(".docx", "_updated.docx")
        doc.save(backup_path)
        print(f"NOTICE: {OUT_DOCX_C1SE18} is currently locked (likely open in Word). Saved updated copy to {backup_path}")

    print("SUCCESS! Documents generated and saved successfully.")

if __name__ == "__main__":
    main()
