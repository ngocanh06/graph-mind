import os
import hashlib
import io
from docx import Document
from PIL import Image

ALIGNED_IMG_PATH = r'd:\graph-mind\diagram_output\architecture\Figure_6.1_Proposal_BFD_Aligned.png'
with open(ALIGNED_IMG_PATH, 'rb') as f:
    ALIGNED_IMG_DATA = f.read()

TARGET_MD5 = hashlib.md5(ALIGNED_IMG_DATA).hexdigest()
TARGET_WIDTH = 3827
TARGET_HEIGHT = 650
PRINTABLE_CX = 5940425
CALCULATED_CY = int(PRINTABLE_CX * TARGET_HEIGHT / TARGET_WIDTH) # 1008956

print(f"Target Image: {ALIGNED_IMG_PATH}")
print(f"  Size: {TARGET_WIDTH}x{TARGET_HEIGHT}, MD5: {TARGET_MD5}")
print(f"  Target drawing XML: cx={PRINTABLE_CX}, cy={CALCULATED_CY}")

def update_bfd_in_document(input_path, output_path=None):
    if output_path is None:
        output_path = input_path
        
    doc = Document(input_path)
    updated = False
    
    for i, p in enumerate(doc.paragraphs):
        t = p.text.strip()
        if 'Figure 6.1' in t or 'Hình 6.1' in t:
            print(f"Found BFD caption at P{i} in {os.path.basename(input_path)}: '{t}'")
            # Look at previous paragraph or current paragraph for drawing
            target_paras = [doc.paragraphs[i-1], p]
            if i >= 2:
                target_paras.append(doc.paragraphs[i-2])
                
            for target_p in target_paras:
                for r in target_p.runs:
                    if 'drawing' in r._element.xml:
                        for node in r._element.iter():
                            if node.tag.endswith('blip'):
                                rel_id = node.attrib.get('{http://schemas.openxmlformats.org/officeDocument/2006/relationships}embed')
                                rel = doc.part.rels[rel_id]
                                rel.target_part._blob = ALIGNED_IMG_DATA
                                print(f"  -> Replaced image blob for rel {rel_id} ({rel.target_ref})")
                                updated = True
                            elif node.tag.endswith('extent'):
                                node.attrib['cx'] = str(PRINTABLE_CX)
                                node.attrib['cy'] = str(CALCULATED_CY)
                                print(f"  -> Updated extent: cx={PRINTABLE_CX}, cy={CALCULATED_CY}")
                            elif node.tag.endswith('ext') and 'cx' in node.attrib:
                                node.attrib['cx'] = str(PRINTABLE_CX)
                                node.attrib['cy'] = str(CALCULATED_CY)
                                print(f"  -> Updated a:ext: cx={PRINTABLE_CX}, cy={CALCULATED_CY}")
            break
            
    if not updated:
        print(f"  [ERROR] No BFD drawing found to update in {os.path.basename(input_path)}")
        return False
        
    try:
        doc.save(output_path)
        print(f"  [SUCCESS] Saved updated document to: {output_path}")
        return True
    except PermissionError:
        print(f"  [LOCKED] Permission denied saving directly to: {output_path}")
        return False
    except Exception as e:
        print(f"  [ERROR] Failed to save {output_path}: {e}")
        return False

# Execute updates
targets = [
    # 1. Unlocked files in final_document
    ('d:/graph-mind/final_document/C1SE18_Proposal_GraphMind_Ver1_2.docx', None),
    ('d:/graph-mind/final_document/C1SE18_SRS_GraphMind_Ver1_2.docx', None),
    # 2. Unlocked files in docs/
    ('d:/graph-mind/docs/01-proposal/C1SE18_Proposal_GraphMind_Ver1.2.docx', None),
    ('d:/graph-mind/docs/05-srs/C1SE18_SRS_GraphMind_Ver1.2.docx', None),
]

for in_p, out_p in targets:
    print(f"\nProcessing: {in_p}")
    update_bfd_in_document(in_p, out_p)

# 3. Potentially locked Ver 1.3 files
ver13_targets = [
    'd:/graph-mind/final_document/C1SE18_Proposal_GraphMind_Ver1_3.docx',
    'd:/graph-mind/final_document/C1SE18_SRS_GraphMind_Ver1_3.docx',
]

for in_p in ver13_targets:
    base_name = os.path.splitext(os.path.basename(in_p))[0]
    alt_out = os.path.join(os.path.dirname(in_p), f"{base_name}_Updated_BFD.docx")
    print(f"\nProcessing Ver1_3: {in_p}")
    # Try direct overwrite
    ok = update_bfd_in_document(in_p, in_p)
    if not ok:
        print(f"  Falling back to saving as {os.path.basename(alt_out)}...")
        update_bfd_in_document(in_p, alt_out)
