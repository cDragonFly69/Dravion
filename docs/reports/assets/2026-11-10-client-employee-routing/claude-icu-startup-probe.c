#include <dlfcn.h>
#include <stdint.h>
#include <stdio.h>

int main(void) {
    void *library = dlopen("/usr/lib/libicucore.A.dylib", RTLD_NOW);
    if (!library) { fprintf(stderr, "%s\n", dlerror()); return 1; }
    void *(*open_zones)(int32_t, const char *, const int32_t *, int32_t *) = dlsym(library, "ucal_openTimeZoneIDEnumeration");
    int32_t (*count_zones)(void *, int32_t *) = dlsym(library, "uenum_count");
    void (*close_zones)(void *) = dlsym(library, "uenum_close");
    if (!open_zones || !count_zones || !close_zones) { return 2; }
    int32_t status = 0;
    void *zones = open_zones(1, NULL, NULL, &status);
    printf("{\"opened\":%s,\"openStatus\":%d", zones ? "true" : "false", status);
    if (zones) {
        int32_t count = count_zones(zones, &status);
        printf(",\"count\":%d,\"countStatus\":%d", count, status);
        close_zones(zones);
    }
    puts("}");
    dlclose(library);
    return 0;
}
