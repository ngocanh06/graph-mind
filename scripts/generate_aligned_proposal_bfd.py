import urllib.request
import zlib
from PIL import Image
import io
import os

puml_text = """@startwbs
skinparam dpi 155
skinparam backgroundColor #FFFFFF
skinparam shadowing false
skinparam roundcorner 8
skinparam defaultFontName "Segoe UI"
skinparam defaultFontSize 12
skinparam defaultFontColor #1E293B
skinparam ArrowColor #1F3A5F
skinparam ArrowThickness 1.3
skinparam ArrowFontColor #1E293B
skinparam ArrowFontSize 11
skinparam TitleFontColor #1F3A5F
skinparam TitleFontSize 15
skinparam PackageBorderColor #1F3A5F
skinparam PackageBackgroundColor #F8FAFC
skinparam PackageFontColor #1F3A5F
skinparam PackageFontSize 12
skinparam RectangleBorderColor #1F3A5F
skinparam RectangleBackgroundColor #FFFFFF
skinparam RectangleFontColor #1F3A5F
skinparam NoteBackgroundColor #FEF3C7
skinparam NoteBorderColor #F59E0B
skinparam NoteFontColor #1E293B
skinparam NoteFontSize 11

<style>
wbsDiagram {
  LineColor #1F3A5F
  LineThickness 1.4
  node {
    BackgroundColor #FFFFFF
    BorderColor #1F3A5F
    BorderThickness 1.3
    FontName "Segoe UI"
    FontSize 11
    FontColor #1E293B
    RoundCorner 8
    Padding 8
  }
  :depth(0) {
    BackgroundColor #1F3A5F
    FontColor #FFFFFF
    FontSize 13
    FontStyle bold
  }
  :depth(1) {
    BackgroundColor #EAF2FF
    BorderColor #3B82F6
    FontColor #1F3A5F
    FontSize 11
    FontStyle bold
  }
}
</style>
* **GRAPHMIND ENTERPRISE KNOWLEDGE MANAGEMENT & DECISION SUPPORT PLATFORM (BFD)**
** **1.0 Data Source & Sync Management**
*** 1.1 Cloud Connection (Drive / Sheets)
*** 1.2 AEGIS Agent & Heartbeat Monitor
*** 1.3 Sync Schedule & Incremental Ingestion
*** 1.4 Data Sync Logs & Telemetry Tracking
*** 1.5 SHA-256 Idempotency Guard (FR53)
*** 1.6 AEGIS Agent Emergency Kill Switch (FR62)
** **2.0 Knowledge Management & Editor**
*** 2.1 Multi-format Doc Preprocessing
*** 2.2 Entity & Relation Extraction (NER/RE)
*** 2.3 Document Explorer & File Preview
*** 2.4 Human-in-the-Loop KG Editor
*** 2.5 Departmental SOP & Internal Wiki
*** 2.6 Doc Upload Approval Gate (FR54)
** **3.0 Hybrid AI Copilot & Search**
*** 3.1 Multi-turn Chat Q&A Sessions
*** 3.2 Semantic Vector Search (Qdrant 384-d)
*** 3.3 Multi-hop KG Traversal (Neo4j)
*** 3.4 Text-to-Cypher & RRF Fusion
*** 3.5 Read-Only Cypher Guard (FR61)
*** 3.6 KG Visualizer & Citation Viewer
** **4.0 Decision Support & Alerts**
*** 4.1 Executive KPI & Revenue Dashboard
*** 4.2 Financial & Contract Risk Alerts
*** 4.3 Automated Web Executive Briefing
*** 4.4 Dept Shift Report Submission (FR55)
*** 4.5 Manager Review & Sign-Off (FR56)
*** 4.6 AI Daily Shift Consolidation LLM (FR57)
** **5.0 Enterprise Multi-facet Search**
*** 5.1 Unified Keyword Search Bar
*** 5.2 Multi-facet Filters (Dept, Date, Status)
** **6.0 System Admin & Security**
*** 6.1 User & 5-Dept Organization Mgmt
*** 6.2 Dynamic 2D RBAC Matrix (FR58)
*** 6.3 Single Active Session via JTI (FR59)
*** 6.4 Password Recovery via OTP (FR60)
*** 6.5 Immutable Audit Trail & Privacy
*** 6.6 LLMOps Token & Inference Telemetry
@endwbs"""

def deflate_and_encode(text):
    compressor = zlib.compressobj(level=9, method=zlib.DEFLATED, wbits=-15)
    deflated = compressor.compress(text.encode('utf-8')) + compressor.flush()
    return encode_64(deflated)

def encode_64(data):
    res = ''
    for i in range(0, len(data), 3):
        b1 = data[i]
        b2 = data[i+1] if i+1 < len(data) else 0
        b3 = data[i+2] if i+2 < len(data) else 0
        c1 = b1 >> 2
        c2 = ((b1 & 0x3) << 4) | (b2 >> 4)
        c3 = ((b2 & 0xF) << 2) | (b3 >> 6)
        c4 = b3 & 0x3F
        res += _encode_6bit(c1 & 0x3F)
        res += _encode_6bit(c2 & 0x3F)
        if i + 1 < len(data):
            res += _encode_6bit(c3 & 0x3F)
        if i + 2 < len(data):
            res += _encode_6bit(c4 & 0x3F)
    return res

def _encode_6bit(b):
    if b < 10: return chr(48 + b)
    b -= 10
    if b < 26: return chr(65 + b)
    b -= 26
    if b < 26: return chr(97 + b)
    b -= 26
    if b == 0: return '-'
    if b == 1: return '_'
    return '?'

hex_str = puml_text.encode('utf-8').hex()
url = f'http://www.plantuml.com/plantuml/png/~h{hex_str}'
req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
with urllib.request.urlopen(req, timeout=15) as resp:
    img_data = resp.read()

img = Image.open(io.BytesIO(img_data))
print('Rendered image successfully! Size:', img.size, 'Bytes:', len(img_data))

out_dir = r'd:\graph-mind\diagram_output\architecture'
os.makedirs(out_dir, exist_ok=True)
out_path = os.path.join(out_dir, 'Figure_6.1_Proposal_BFD_Aligned.png')
with open(out_path, 'wb') as f:
    f.write(img_data)
print('Saved to', out_path)

puml_path = os.path.join(out_dir, 'Figure_6.1_Proposal_BFD_Aligned.puml')
with open(puml_path, 'w', encoding='utf-8') as f:
    f.write(puml_text)
print('Saved puml to', puml_path)
