package main

import (
	"testing"

	clerkhttp "github.com/clerk/clerk-sdk-go/v2/http"
)

// A public test key (Clerk development instance JWKS), in the three forms an env var can carry.
const testPEM = `-----BEGIN PUBLIC KEY-----
MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAp5gO4RFdBDqO/7wTVMCd
0XTaEB44LPYndwG32TSISAWstSvb43wVqXe/YxGLd+Y50eMIcSY88EIEfS93yciu
Dwijn1j5RsaEooY6mpXa2JSME7eNAjILryByaDKpMjKMmvdLEYxGRamnWrx31HqO
WIatgMl17LNoYRgIt6pJg/OKKpUVmzKwUqNzE9JN4EE7qCLN3PFbXe/hkcY9BkyS
/Q3LrxXdSRzKy+vdoRFfXUfJbHKn5LHpTrDobaXJF1urxuPPsJQ1aq+1Qf/88flz
4iB5c7XAWNALh434lu2itFM8cIyp8hi7rkkpi3o2kC8od1bxlBuEH3ki9n2Z9MJi
CQIDAQAB
-----END PUBLIC KEY-----`

func TestJWTKeyForms(t *testing.T) {
	body := "MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAp5gO4RFdBDqO/7wTVMCd0XTaEB44LPYndwG32TSISAWstSvb43wVqXe/YxGLd+Y50eMIcSY88EIEfS93yciuDwijn1j5RsaEooY6mpXa2JSME7eNAjILryByaDKpMjKMmvdLEYxGRamnWrx31HqOWIatgMl17LNoYRgIt6pJg/OKKpUVmzKwUqNzE9JN4EE7qCLN3PFbXe/hkcY9BkyS/Q3LrxXdSRzKy+vdoRFfXUfJbHKn5LHpTrDobaXJF1urxuPPsJQ1aq+1Qf/88flz4iB5c7XAWNALh434lu2itFM8cIyp8hi7rkkpi3o2kC8od1bxlBuEH3ki9n2Z9MJiCQIDAQAB"
	escaped := `-----BEGIN PUBLIC KEY-----\nMIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAp5gO4RFdBDqO/7wTVMCd\n0XTaEB44LPYndwG32TSISAWstSvb43wVqXe/YxGLd+Y50eMIcSY88EIEfS93yciu\nDwijn1j5RsaEooY6mpXa2JSME7eNAjILryByaDKpMjKMmvdLEYxGRamnWrx31HqO\nWIatgMl17LNoYRgIt6pJg/OKKpUVmzKwUqNzE9JN4EE7qCLN3PFbXe/hkcY9BkyS\n/Q3LrxXdSRzKy+vdoRFfXUfJbHKn5LHpTrDobaXJF1urxuPPsJQ1aq+1Qf/88flz\n4iB5c7XAWNALh434lu2itFM8cIyp8hi7rkkpi3o2kC8od1bxlBuEH3ki9n2Z9MJi\nCQIDAQAB\n-----END PUBLIC KEY-----\n`
	for name, k := range map[string]string{"pem": testPEM, "single-line body": body, "escaped newlines": escaped} {
		if err := clerkhttp.JSONWebKey(normalizeKey(k))(&clerkhttp.AuthorizationParams{}); err != nil {
			t.Errorf("%s: %v", name, err)
		}
	}
}
