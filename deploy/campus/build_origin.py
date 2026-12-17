"""Build a standalone campus entrypoint from the installed shared ledger release."""
import ast
from pathlib import Path

source = Path('/opt/studio-billing/app.py').read_text()
tree = ast.parse(source)
skip = {'startup'}
for node in tree.body:
    if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef)) and node.name in skip:
        node.decorator_list.clear()
    if isinstance(node, ast.Expr) and isinstance(node.value, ast.Call):
        call = ast.unparse(node.value.func)
        if call in {'trc20_gateway.start_scanner','trc20_gateway.install','_install_kr_delivery',
                    'store.install','project_downloads.install','products_admin.install'} or call.startswith(
                    ('Conversion(', 'Sync(', 'Friends(', 'Sharing(', 'OAuth(', 'Avatar(')):
            node.value = ast.Constant(None)
out = ast.unparse(tree)
assert 'trc20_gateway.start_scanner(' not in out
Path('ledger_api.py').write_text(out+'\n')
