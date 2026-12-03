#import <Foundation/Foundation.h>
#import <Security/Security.h>

int main(void) {
  @autoreleasepool {
    OSStatus interaction = SecKeychainSetUserInteractionAllowed(false);
    NSMutableArray *items = [NSMutableArray array];
    if (interaction != errSecSuccess) return 1;
    for (NSString *service in @[@"orca Safe Storage", @"Dravion Safe Storage", @"Tavro Safe Storage"]) {
      NSMutableDictionary *result = [NSMutableDictionary dictionaryWithDictionary:@{@"service": service}];
      SecKeychainItemRef item = NULL;
      // NULL password outputs request only the item reference, never the secret.
      const char *name = service.UTF8String;
      OSStatus found = SecKeychainFindGenericPassword(NULL, (UInt32)strlen(name), name, 0, NULL, NULL, NULL, &item);
      result[@"lookupStatus"] = @(found);
      if (found == errSecSuccess) {
        SecAccessRef access = NULL;
        OSStatus accessStatus = SecKeychainItemCopyAccess(item, &access);
        result[@"accessStatus"] = @(accessStatus);
        if (accessStatus == errSecSuccess) {
          CFArrayRef acls = NULL;
          OSStatus listStatus = SecAccessCopyACLList(access, &acls);
          result[@"listStatus"] = @(listStatus);
          NSMutableArray *entries = [NSMutableArray array];
          if (listStatus == errSecSuccess) {
            for (CFIndex i = 0; i < CFArrayGetCount(acls); i++) {
              SecACLRef acl = (SecACLRef)CFArrayGetValueAtIndex(acls, i);
              CFArrayRef apps = NULL;
              CFStringRef description = NULL;
              SecKeychainPromptSelector selector = 0;
              OSStatus contentsStatus = SecACLCopyContents(acl, &apps, &description, &selector);
              NSMutableDictionary *entry = [NSMutableDictionary dictionaryWithDictionary:@{@"status": @(contentsStatus)}];
              if (contentsStatus == errSecSuccess) {
                entry[@"promptSelector"] = @(selector);
                entry[@"allApplications"] = @(apps == NULL);
                CFArrayRef auth = SecACLCopyAuthorizations(acl);
                if (auth) { entry[@"authorizations"] = CFBridgingRelease(auth); }
                NSMutableArray *paths = [NSMutableArray array];
                if (apps) {
                  for (CFIndex j = 0; j < CFArrayGetCount(apps); j++) {
                    CFDataRef data = NULL;
                    OSStatus dataStatus = SecTrustedApplicationCopyData((SecTrustedApplicationRef)CFArrayGetValueAtIndex(apps,j), &data);
                    if (dataStatus == errSecSuccess) {
                      NSData *bytes = CFBridgingRelease(data);
                      NSString *path = [[NSString alloc] initWithData:bytes encoding:NSUTF8StringEncoding];
                      if (path) [paths addObject:[path stringByTrimmingCharactersInSet:[NSCharacterSet characterSetWithRange:NSMakeRange(0,1)]]];
                    }
                  }
                  CFRelease(apps);
                }
                entry[@"trustedApplicationPaths"] = paths;
                if (description) CFRelease(description);
              }
              [entries addObject:entry];
            }
            CFRelease(acls);
          }
          result[@"aclEntries"] = entries;
          CFRelease(access);
        }
        CFRelease(item);
      }
      [items addObject:result];
    }
    NSDictionary *output = @{@"interactionAllowed": @NO, @"passwordRequested": @NO, @"items": items};
    NSData *json = [NSJSONSerialization dataWithJSONObject:output options:NSJSONWritingPrettyPrinted error:NULL];
    fwrite(json.bytes, 1, json.length, stdout);
    fputc('\n', stdout);
  }
  return 0;
}
