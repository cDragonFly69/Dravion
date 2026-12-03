"""Check only whether macOS permits creating a dynamic-store session; read no settings."""
import ctypes
import json

core = ctypes.CDLL('/System/Library/Frameworks/CoreFoundation.framework/CoreFoundation')
system = ctypes.CDLL('/System/Library/Frameworks/SystemConfiguration.framework/SystemConfiguration')
core.CFStringCreateWithCString.argtypes = [ctypes.c_void_p, ctypes.c_char_p, ctypes.c_uint32]
core.CFStringCreateWithCString.restype = ctypes.c_void_p
core.CFRelease.argtypes = [ctypes.c_void_p]
system.SCDynamicStoreCreateWithOptions.argtypes = [ctypes.c_void_p] * 5
system.SCDynamicStoreCreateWithOptions.restype = ctypes.c_void_p
system.SCError.restype = ctypes.c_int
name = core.CFStringCreateWithCString(None, b'DravionSyntheticDoctorProbe', 0x08000100)
store = system.SCDynamicStoreCreateWithOptions(None, name, None, None, None)
error = system.SCError() if not store else 0
print(json.dumps({'storeCreated': bool(store), 'systemConfigurationError': error}))
if store:
    core.CFRelease(store)
core.CFRelease(name)
