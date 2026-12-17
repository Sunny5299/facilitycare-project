variable "aws_region" {
  type = string
}

variable "ami_id" {
  type = string
}

variable "instance_type" {
  type    = string
  default = "t3.micro"
}

variable "key_name" {
  description = "Existing AWS EC2 key pair name"
  type        = string
}

variable "ssh_cidr" {
  type = string
}

variable "bucket_suffix" {
  description = "Unique suffix for S3 bucket names"
  type        = string
}
variable "ssm_instance_profile" {
  description = "Approved EC2 instance profile for SSM and S3 release access"
  type        = string
  default     = null
}