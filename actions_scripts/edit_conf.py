# edit_conf.py
# Holden Bailey 2026
#
# A simple script that parses command line arguments to modify a "key: value"-styled configuration file.
# Intended for editing, but will, incidentally, also create new files (though not directories)

from pathlib import Path
import sys

use_str = "Usage: python edit_conf.py <conf_path> key1=\"value1\" [key2=\"value2\"] ..."

def gather_idx(keys:list[str]):
    ...

if __name__ == '__main__':
    if len(sys.argv) < 3:
        print('Error: too few arguments!')
        print(use_str)
        exit(1)
    path_arg = sys.argv[1]
    conf = Path(path_arg)
    for dir_path, _, _ in conf.parent.walk():
        if not dir_path.exists():
            print(f'Error: directory \"{dir_path.name}\" in conf_path \"{path_arg}\" does not exist!')
            exit(1)
    if not conf.exists():
        print(f'Conf file not found at \"{conf.parent}\" - Creating...')
        conf.touch()
    if not conf.is_file():
        print(f'Error: conf_path argument \"{path_arg}\" is not a file!')
        exit(1)
    edits:dict[str,str] = {}
    for i, arg in enumerate(sys.argv[2:]):
        if not '=' in arg:
            print(f'Error: argument {i+3} \"{arg}\" is invalid!')
            exit(1)
        k, v = arg.split('=')
        edits[k] = v
    conf_vals = {line.split(':')[0]: ':'.join(line.split(':')[1:]).strip() for line in conf.read_text().splitlines()}
    conf_vals.update(edits)
    conf.write_text('\n'.join([f'{k}: {v}' for k, v in conf_vals.items()]))
    print(f'Edits successfully saved to {conf}')