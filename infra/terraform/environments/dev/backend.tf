terraform {
  # State remoto compartido por proyecto, separado por entorno.
  # El bucket tiene versioning y cifrado SSE habilitados y se crea con
  # infra/terraform/bootstrap/state (una sola vez).
  backend "s3" {
    bucket       = "afperdomocorp-products-launcher-tfstate"
    key          = "dev/terraform.tfstate"
    region       = "us-east-2"
    encrypt      = true
    use_lockfile = true
  }
}
