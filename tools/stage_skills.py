"""Preview or copy project-local assets without changing existing instructions or network state."""
import argparse,hashlib,json
from pathlib import Path
SOURCE=Path(__file__).resolve().parents[1]
def digest(path):return hashlib.sha256(path.read_bytes()).hexdigest()
def assets(include_agent=False,source=SOURCE):
    paths=[]
    for root in [source/'.claude/skills/app-quality',source/'.claude/skills/quality-review',source/'.claude/skills/japanese-writing-review']:
        paths.extend(p for p in sorted(root.rglob('*')) if p.is_file() and not p.is_symlink())
    if include_agent:paths.append(source/'.claude/agents/app-quality-reviewer.md')
    return [(p,p.relative_to(source)) for p in paths]
def safe_destination(root,relative):
    target=root
    for part in relative.parts:
        target=target/part
        if target.is_symlink():raise ValueError(f'symlink destination: {relative}')
        if target.exists() and target!=root/relative and not target.is_dir():raise ValueError(f'non-directory parent: {relative}')
    return target
def stage(target,apply=False,include_agent=False,source=SOURCE):
    target=Path(target)
    if target.is_symlink() or not target.is_dir():raise ValueError('existing project root required')
    target=target.resolve()
    plan=[]
    for src,relative in assets(include_agent,source):
        dest=safe_destination(target,relative)
        status='new' if not dest.exists() else 'same' if dest.is_file() and digest(dest)==digest(src) else 'conflict'
        plan.append({'path':relative.as_posix(),'status':status,'sha256':digest(src)})
    conflicts=[p for p in plan if p['status']=='conflict'];wrote=[]
    if apply and not conflicts:
        for src,relative in assets(include_agent,source):
            entry=next(p for p in plan if p['path']==relative.as_posix())
            if entry['status']!='new':continue
            dest=safe_destination(target,relative)
            dest.parent.mkdir(parents=True,exist_ok=True)
            with dest.open('xb') as out:out.write(src.read_bytes())
            wrote.append(dest)
            if digest(dest)!=entry['sha256']:raise RuntimeError('copy verification failed; inspect copied files')
    return {'mode':'apply' if apply else 'preview','conflicts':len(conflicts),'copied':len(wrote),'files':plan}
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('target');p.add_argument('--apply',action='store_true');p.add_argument('--include-agent',action='store_true')
    a=p.parse_args();r=stage(a.target,a.apply,a.include_agent)
    print(json.dumps(r,ensure_ascii=False,indent=2));raise SystemExit(2 if r['conflicts'] else 0)
