#import <Foundation/Foundation.h>

int main(int argc, const char *argv[]) {
  @autoreleasepool {
    if (argc != 2) return 2;
    NSBundle *bundle = [NSBundle bundleWithPath:@(argv[1])];
    NSString *rawName = bundle.infoDictionary[@"CFBundleName"];
    NSString *localizedName = [bundle objectForInfoDictionaryKey:@"CFBundleName"];
    NSDictionary *result = @{
      @"rawName": rawName ?: [NSNull null],
      @"localizedName": localizedName ?: [NSNull null],
      @"bundleIdentifier": bundle.bundleIdentifier ?: [NSNull null]
    };
    NSData *data = [NSJSONSerialization dataWithJSONObject:result options:0 error:nil];
    puts([[NSString alloc] initWithData:data encoding:NSUTF8StringEncoding].UTF8String);
    return [rawName isEqualToString:@"Dravion"] && [localizedName isEqualToString:@"Tavro"] ? 0 : 1;
  }
}
