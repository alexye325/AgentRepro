"""Offline only. Extract a single pinned regular file without using tar paths."""
import hashlib, json, pathlib, tarfile, shutil, tempfile, os
root = pathlib.Path('targets/0.180.0')
asset = json.loads(pathlib.Path('case71611/tui/asset.json').read_text())
name = 'codex-x86_64-unknown-linux-musl'
expected = '5e71d014a798f154f0bf569f7b3b580b6506ddc3981fadbe8c7947c9bb8ea008'
def digest(f):
    return hashlib.file_digest(f, 'sha256').hexdigest()
with (root/'cli.tgz').open('rb') as f:
    actual = digest(f)
    print('archive', actual, flush=True)
    if actual != expected or asset['digest'] != 'sha256:'+expected or asset['name'] != name+'.tar.gz' or os.fstat(f.fileno()).st_size != asset['size']:
        raise ValueError('release digest or size mismatch')
    f.seek(0)
    with tarfile.open(fileobj=f,mode='r:gz') as tar, tempfile.TemporaryDirectory(dir=root) as d:
        m = tar.next()
        if not m or m.name != name or not m.isfile() or m.issparse() or not 0 < m.size < 600000000:
            raise ValueError('unexpected member')
        dst = pathlib.Path(d)/'codex'
        with dst.open('xb') as out, tar.extractfile(m) as src:
            shutil.copyfileobj(src,out)
        if tar.next() or dst.stat().st_size != m.size:
            raise ValueError('unexpected archive layout')
        with dst.open('rb') as binary:
            sha = digest(binary)
        dst.chmod(0o500)
        print(m.name, m.size, sha)
        if (root/'codex').exists():
            with (root/'codex').open('rb') as old:
                if digest(old)!=sha: raise ValueError('different binary present')
        else:
            os.link(dst,root/'codex')
        (root/'sha256').write_text(sha+'\n')
