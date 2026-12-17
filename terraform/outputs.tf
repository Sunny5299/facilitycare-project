output "elastic_ip" {
  description = "Public Elastic IP of FacilityCare EC2"
  value       = aws_eip.web.public_ip
}

output "ec2_public_ip" {
  value = aws_instance.web.public_ip
}

output "app_url" {
  description = "HTTP URL served by Nginx on EC2"
  value       = "http://${aws_eip.web.public_ip}"
}

output "vpc_id" {
  value = aws_vpc.main.id
}

output "subnet_id" {
  value = aws_subnet.public.id
}

output "releases_bucket" {
  value = aws_s3_bucket.releases.bucket
}

output "evidence_bucket" {
  value = aws_s3_bucket.evidence.bucket
}
