import urllib.request
import http.cookiejar
import re
import sys

def download_file_from_google_drive(file_id, destination):
    print(f"[*] Starting download of Google Drive file ID: {file_id}")
    url = f"https://docs.google.com/uc?export=download&id={file_id}"
    
    # Use a CookieJar to handle the session and confirmation cookies
    cj = http.cookiejar.CookieJar()
    opener = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(cj))
    urllib.request.install_opener(opener)

    try:
        # Request the URL
        print(f"[*] Sending initial request to: {url}")
        req = urllib.request.Request(
            url, 
            headers={'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'}
        )
        with urllib.request.urlopen(req) as response:
            content = response.read()
            
            # Check if this is the warning HTML page by searching for a confirmation token
            html_text = content.decode('utf-8', errors='ignore')
            confirm_match = re.search(r'confirm=([A-Za-z0-9_-]+)', html_text)
            
            if confirm_match:
                confirm_token = confirm_match.group(1)
                print(f"[*] Large file warning detected. Confirm token found: {confirm_token}")
                confirm_url = f"https://docs.google.com/uc?export=download&id={file_id}&confirm={confirm_token}"
                
                print(f"[*] Downloading file using confirmation URL...")
                confirm_req = urllib.request.Request(
                    confirm_url,
                    headers={'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'}
                )
                with urllib.request.urlopen(confirm_req) as confirm_response:
                    with open(destination, 'wb') as f:
                        f.write(confirm_response.read())
            else:
                print(f"[*] Downloading file directly (no warning page)...")
                with open(destination, 'wb') as f:
                    f.write(content)
                    
        print(f"[+] Download complete! Pre-trained model weights successfully saved as: {destination}")
    except Exception as e:
        print(f"[-] Download process failed: {e}")
        sys.exit(1)

if __name__ == "__main__":
    drive_id = "1_QXMiHGPAyHuuatZqrBm0WBnv7Hz1700"
    output_filename = "meteorological_model.pth"
    download_file_from_google_drive(drive_id, output_filename)
