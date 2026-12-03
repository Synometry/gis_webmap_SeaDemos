# config.py
# Holden Bailey 2026
#
# Manages configuration settings for the scripts in this directory

from pathlib import Path
import atexit
import types
from typing import TYPE_CHECKING, Any, Callable, NamedTuple
import log
log.register()

_config_path = Path('./scripts/config.txt')
_config_path.touch()

class ConfigEntry[T](NamedTuple):
    default: T
    valtype: type[T]

#                          str->val  val->str
_castmap: dict[type, tuple[Callable, Callable]] = {
    bool: (
        lambda s: s.lower() == 'true',
        lambda b: str(b).lower()
    ),
    tuple: (
        lambda s: tuple([float(f.strip()) for f in s.strip('()').split(',')]),
        lambda t: str(t)
    ),
}

# main dict - names, types, and defaults
_mdict: dict[str, ConfigEntry] = {
    'write_to_file':            ConfigEntry[bool](True, bool),
    'dir_external_data':        ConfigEntry[Path](Path('./ext_data'), Path),
    'dir_figures':              ConfigEntry[Path](Path('./main/figures'), Path),
    'password':                 ConfigEntry[str]('password', str),
    'auto_use_config_password': ConfigEntry[bool](False, bool),
    'primary_color':            ConfigEntry[tuple]((0, 70/255, 173/255), tuple),
    'screen_dpi':               ConfigEntry[float](100, float),
}

if TYPE_CHECKING:
    # Populates IDE suggestions with dynamic config fields - exclusively for my convenience
    write_to_file: bool
    set_write_to_file: Callable[[bool], None]
    dir_external_data: Path
    set_dir_external_data: Callable[[Path], None]
    dir_figures: Path
    set_dir_figures: Callable[[Path], None]
    password: str
    set_password: Callable[[str], None]
    auto_use_config_password: bool
    set_auto_use_config_password: Callable[[bool], None]
    primary_color: tuple[float, float, float]
    set_primary_color: Callable[[tuple[float, float, float]], None]
    screen_dpi: float
    set_screen_dpi: Callable[[float], None]

_idict: dict[str, str] = {}
for k, v in _mdict.items():
    _idict[k] = _castmap.get(type(v), (type(v), str))[1](v.default)

def __getattr__(name: str) -> Any:
    func_flag = name.startswith('set_')
    name = name.removeprefix('set_')
    if func_flag and name in _idict.keys():
        def setter(value: Any):
            _idict[name] = _castmap.get(_mdict[name].valtype, (_mdict[name].valtype, str))[1](value)
        return setter
    if name in _idict.keys():
        return _castmap.get(_mdict[name].valtype, (_mdict[name].valtype, str))[0](_idict[name])
    raise AttributeError(f'Module \"{__name__}\" has no attribute \"{name}\"')

def __dir__():
    return [globals().keys()] + [_mdict.keys()] + [f'set_{k}' for k in _mdict.keys()]

with _config_path.open('rt') as conf_file:
    for line in conf_file.readlines():
        key, val = [side.strip('\'\"').strip() for side in line.split(':')]
        __getattr__(f'set_{key}')(val)
log.log(f'Loaded configuration from \"{_config_path}\"')

def _write_to_file() -> None:
    log.log('Writing config to disk...')
    with _config_path.open('wt') as conf_file:
        conf_file.write('\n'.join([f'{k}: {v}' for k, v in _idict.items()]))
    log.log(f'Saved config to \"{_config_path}\"')
atexit.register(_write_to_file)

if __name__ == '__main__':
    test_setting = __getattr__('auto_use_config_password')
    log.log(f'{test_setting=}')
    setter = __getattr__('set_auto_use_config_password')
    log.log(setter)
    setter(not test_setting)
    test_setting = __getattr__('auto_use_config_password')
    log.log(f'{test_setting=}')
    ...