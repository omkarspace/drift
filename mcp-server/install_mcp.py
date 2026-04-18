"""
Darpan MCP Installation Script
==============================

Automates the installation and configuration of the Darpan MCP server
for supported clients like Claude Desktop.
"""

import os
import sys
import json
import platform
import shutil
from pathlib import Path

def install():
    print("💠 Darpan दर्पण MCP Installation Tool")
    print("-" * 40)

    # 1. Check requirements
    if sys.version_info < (3, 10):
        print("❌ Error: Python 3.10+ required")
        return

    mcp_dir = Path(__file__).parent.absolute()
    server_path = mcp_dir / "darpan_mcp.py"
    
    # 2. Setup configuration
    config = {
        "mcpServers": {
            "darpan": {
                "command": "python",
                "args": [str(server_path)],
                "env": {
                    "DARPAN_API_URL": os.environ.get("DARPAN_API_URL", "http://localhost:8000"),
                    "DARPAN_API_KEY": os.environ.get("DARPAN_API_KEY", "")
                }
            }
        }
    }

    # 3. Detect client configuration paths
    if platform.system() == "Windows":
        claude_config = Path(os.path.expandvars(r"%APPDATA%\Claude\claude_desktop_config.json"))
    elif platform.system() == "Darwin":
        claude_config = Path(os.path.expanduser("~/Library/Application Support/Claude/claude_desktop_config.json"))
    else:
        print("⚠️  Warning: Platform not explicitly supported for automatic Claude Desktop setup.")
        claude_config = None

    if claude_config:
        print(f"🔍 Found Claude Desktop config at: {claude_config}")
        
        # Merge if exists
        try:
            if claude_config.exists():
                with open(claude_config, 'r') as f:
                    existing = json.load(f)
                
                if "mcpServers" not in existing:
                    existing["mcpServers"] = {}
                
                existing["mcpServers"]["darpan"] = config["mcpServers"]["darpan"]
                merged_config = existing
                print("📝 Merging Darpan into existing configuration...")
            else:
                merged_config = config
                claude_config.parent.mkdir(parents=True, exist_ok=True)
                print("🆕 Creating new configuration...")

            with open(claude_config, 'w') as f:
                json.dump(merged_config, f, indent=2)
            
            print("✅ Successfully registered Darpan MCP server with Claude Desktop")
        except Exception as e:
            print(f"❌ Failed to update config: {e}")

    print("-" * 40)
    print("🚀 Darpan MCP is ready!")
    print("Next steps:")
    print(f"1. pip install -r {mcp_dir / 'requirements.txt'}")
    print("2. Restart your MCP client (e.g., Claude Desktop)")
    print("3. Ensure Darpan API is running at the configured URL")

if __name__ == "__main__":
    install()
AttributeError: 'MirroredModel' object has no attribute 'predict'
