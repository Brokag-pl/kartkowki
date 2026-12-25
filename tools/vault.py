#!/usr/bin/env python3
"""pack: bank/ -> bank.enc ; unpack: bank.enc -> bank/. Passphrase in ATLAS_PASS."""
import hashlib,io,os,sys,tarfile
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
key=lambda salt:hashlib.pbkdf2_hmac('sha256',os.environ['ATLAS_PASS'].strip().encode(),salt,700000,32)
if sys.argv[1]=='pack':
    b=io.BytesIO()
    with tarfile.open(fileobj=b,mode='w:gz') as t:
        t.add('bank',filter=lambda i:None if '__pycache__' in i.name or i.name.endswith('.csv') else i)
    salt,iv=os.urandom(16),os.urandom(12)
    open('bank.enc','wb').write(salt+iv+AESGCM(key(salt)).encrypt(iv,b.getvalue(),None))
else:
    d=open('bank.enc','rb').read()
    with tarfile.open(fileobj=io.BytesIO(AESGCM(key(d[:16])).decrypt(d[16:28],d[28:],None))) as t:
        t.extractall('.',filter='data')
