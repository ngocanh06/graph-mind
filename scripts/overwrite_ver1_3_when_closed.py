import os
import shutil
import time

files = [
    ('d:/graph-mind/final_document/C1SE18_Proposal_GraphMind_Ver1_3_Updated_BFD.docx',
     'd:/graph-mind/final_document/C1SE18_Proposal_GraphMind_Ver1_3.docx'),
    ('d:/graph-mind/final_document/C1SE18_SRS_GraphMind_Ver1_3_Updated_BFD.docx',
     'd:/graph-mind/final_document/C1SE18_SRS_GraphMind_Ver1_3.docx'),
]

for src, dst in files:
    if not os.path.exists(src):
        print(f"Source file not found: {src}")
        continue
    try:
        shutil.copy2(src, dst)
        print(f"SUCCESS: Overwritten {os.path.basename(dst)} with updated BFD version!")
        os.remove(src)
        print(f"Cleaned up temporary file: {os.path.basename(src)}")
    except PermissionError:
        print(f"FAILED: {os.path.basename(dst)} is still locked by Microsoft Word. Please close Word and re-run.")
    except Exception as e:
        print(f"Error copying {src} to {dst}: {e}")
