"""Read-only bounded inventory. Does not inspect file contents or follow symlinks."""
import os, sys, json
from pathlib import Path
EXCLUDED={'.git','node_modules','.venv','venv','__pycache__','dist','build','.cache','.idea','.ssh','secrets','credentials','uploads','data','logs'}
SUFFIX={'.py','.js','.mjs','.cjs','.ts','.tsx','.jsx','.html','.css','.md','.json','.toml','.yaml','.yml','.txt','.sql'}
def inventory(root, limit=500):
    root=Path(root)
    if root.is_symlink(): raise ValueError("symlink root not allowed")
    root=root.resolve(strict=True)
    if not root.is_dir(): raise ValueError('directory required')
    result=[]
    for current, dirs, files in os.walk(root, followlinks=False):
        dirs[:]=sorted(d for d in dirs if d not in EXCLUDED and not d.startswith('.') and not (Path(current)/d).is_symlink())
        for f in sorted(files):
            p=Path(current)/f
            if (f.startswith('.') or any(x in f.lower() for x in ('secret','credential','password','token','private','key')) or p.is_symlink() or p.suffix.lower() not in SUFFIX): continue
            if len(result)==limit: return {'files':result,'truncated':True}
            result.append(str(p.relative_to(root)))
    return {'files':result,'truncated':False}
if __name__=='__main__':
    print(json.dumps(inventory(sys.argv[1]),ensure_ascii=False,indent=2))
