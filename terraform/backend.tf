terraform {
  backend "s3" {
    bucket       = "facilitycare-tfstate-participant29-fc"
    key          = "facilitycare/terraform.tfstate"
    region       = "ap-south-1"
    encrypt      = true
    use_lockfile = true
  }
}
 