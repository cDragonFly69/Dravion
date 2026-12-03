# BEGIN Antigravity local system proxy
if [[ ${ANTIGRAVITY_RESOLVING_ENVIRONMENT:-} == 1 ]] &&
   (( ! ${+HTTP_PROXY} && ! ${+HTTPS_PROXY} && ! ${+ALL_PROXY} &&
      ! ${+http_proxy} && ! ${+https_proxy} && ! ${+all_proxy} )); then
  () {
    local ag_port
    ag_port=$(/usr/sbin/scutil --proxy | /usr/bin/awk '
      /^  [^ ]+ : / { field[$1] = $3 }
      END {
        if (field["HTTPEnable"] == 1 && field["HTTPSEnable"] == 1 &&
            field["HTTPProxy"] == "127.0.0.1" && field["HTTPSProxy"] == "127.0.0.1" &&
            field["HTTPPort"] == field["HTTPSPort"] && field["HTTPPort"] ~ /^[0-9]+$/ &&
            field["HTTPPort"] > 0 && field["HTTPPort"] + 0 <= 65535 &&
            field["ProxyAutoConfigEnable"] != 1 && field["ProxyAutoDiscoveryEnable"] != 1 &&
            !("__SCOPED__" in field) && !("__SUPPLEMENTAL__" in field))
          print field["HTTPPort"]
      }')
    if [[ -n $ag_port ]]; then
      export HTTPS_PROXY="http://127.0.0.1:$ag_port"
      export HTTP_PROXY="$HTTPS_PROXY" https_proxy="$HTTPS_PROXY" http_proxy="$HTTPS_PROXY"
      if (( ! ${+NO_PROXY} && ! ${+no_proxy} )); then
        # Keep the same local-network exclusions as this Mac's Antigravity launcher.
        export NO_PROXY='localhost,127.0.0.1,::1,10.0.0.0/8,172.16.0.0/12,192.168.0.0/16'
        export no_proxy="$NO_PROXY"
      fi
    fi
  }
fi
# END Antigravity local system proxy
