# File: app/generate_qr_code.py

import pyotp 
import qrcode
from io import BytesIO

totp =pyotp.TOTP("PUQCYBDOAHNQFNF5P3XLNBMTDEBV67MG").provisioning_uri("Test", issuer_name="MyApp")
qr = qrcode.make(totp)
buf = BytesIO()
qr.save(buf, format="PNG")
buf.seek(0)
with open("test.png", "wb") as f:
    f.write(buf.getvalue())