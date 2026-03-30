import json
import os
import sys
from datetime import datetime

class AuditAnalyzer:
    """
    Tactical Utility for analyzing Secure Workspace Platform audit logs.
    Identifies suspicious patterns and security anomalies.
    """

    def __init__(self, log_path):
        self.log_path = log_path
        self.events = []

    def load_logs(self):
        if not os.path.exists(self.log_path):
            print(f"[ ERROR ]: Node log not identified at {self.log_path}")
            return False
            
        with open(self.log_path, 'r') as f:
            for line in f:
                try:
                    self.events.append(json.loads(line))
                except:
                    continue
        return True

    def scan_for_threats(self):
        print(f"--- SECURITY AUDIT SCAN: {datetime.now()} ---\n")
        
        suspicious_ips = {}
        failed_logins = {}
        
        for event in self.events:
            # Check for failed authentication storms
            if event.get("event_type") == "AUTH_LOGIN_FAILURE":
                ip = event.get("ip_address")
                failed_logins[ip] = failed_logins.get(ip, 0) + 1
            
            # Check for suspicious activity detections
            if event.get("event_type") == "SECURITY_SUSPICIOUS_ACTIVITY":
                print(f"[ ALERT ]: Suspicious activity detected from {event.get('username')} [{event.get('ip_address')}]")
                print(f"          Detail: {event.get('error_message')}\n")

        # Report IP outliers
        for ip, count in failed_logins.items():
            if count > 10:
                print(f"[ WARNING ]: High-frequency authentication failure from IP {ip} ({count} attempts)")

    def generate_summary(self):
        print(f"\nAudit Analysis Complete. Total Events Scanned: {len(self.events)}")

def main():
    path = sys.argv[1] if len(sys.argv) > 1 else "security/audit/audit_log_sample.txt"
    analyzer = AuditAnalyzer(path)
    if analyzer.load_logs():
        analyzer.scan_for_threats()
        analyzer.generate_summary()

if __name__ == "__main__":
    main()
