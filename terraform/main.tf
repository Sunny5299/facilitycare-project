resource "aws_vpc" "main" {
  cidr_block           = "10.0.0.0/16"
  enable_dns_hostnames = true

  tags = {
    Name = "facilitycare-vpc"
  }
}

resource "aws_subnet" "public" {
  vpc_id                  = aws_vpc.main.id
  cidr_block              = "10.0.1.0/24"
  map_public_ip_on_launch = true

  tags = {
    Name = "facilitycare-subnet"
  }
}

resource "aws_internet_gateway" "main" {
  vpc_id = aws_vpc.main.id

  tags = {
    Name = "facilitycare-igw"
  }
}

resource "aws_route_table" "public" {
  vpc_id = aws_vpc.main.id

  route {
    cidr_block = "0.0.0.0/0"
    gateway_id = aws_internet_gateway.main.id
  }

  tags = {
    Name = "facilitycare-public-rt"
  }
}

resource "aws_route_table_association" "public" {
  subnet_id      = aws_subnet.public.id
  route_table_id = aws_route_table.public.id
}

resource "aws_security_group" "web" {
  name_prefix = "facilitycare-web-"
  vpc_id      = aws_vpc.main.id

  tags = {
    Name = "facilitycare-web-sg"
  }
}

resource "aws_vpc_security_group_ingress_rule" "http" {
  security_group_id = aws_security_group.web.id
  cidr_ipv4         = "0.0.0.0/0"
  from_port         = 80
  to_port           = 80
  ip_protocol       = "tcp"
}

resource "aws_vpc_security_group_ingress_rule" "ssh" {
  security_group_id = aws_security_group.web.id
  cidr_ipv4         = var.ssh_cidr
  from_port         = 22
  to_port           = 22
  ip_protocol       = "tcp"
}

resource "aws_vpc_security_group_egress_rule" "outbound" {
  security_group_id = aws_security_group.web.id
  cidr_ipv4         = "0.0.0.0/0"
  ip_protocol       = "-1"
}
resource "aws_instance" "web" {
  ami                         = var.ami_id
  instance_type               = var.instance_type
  key_name                    = var.key_name
  subnet_id                   = aws_subnet.public.id
  vpc_security_group_ids      = [aws_security_group.web.id]
  associate_public_ip_address = true
  iam_instance_profile        = var.ssm_instance_profile

  user_data_replace_on_change = true

  root_block_device {
    volume_size = 12
    encrypted   = true
  }

  user_data = <<-EOF
#!/bin/bash
set -euxo pipefail

# Update and install packages
dnf install -y nginx unzip

# Create application directories
mkdir -p /var/www/facilitycare/releases
mkdir -p /var/www/facilitycare/shared
mkdir -p /var/www/facilitycare/current

# Create initial website
cat > /var/www/facilitycare/current/index.html <<'HTML'
<!DOCTYPE html>
<html>
<head>
    <title>FacilityCare</title>
</head>
<body>
    <h1>FacilityCare Nginx Server Ready</h1>
    <p>EC2 provisioned successfully using Terraform.</p>
</body>
</html>
HTML

# Configure Nginx
cat > /etc/nginx/conf.d/facilitycare.conf <<'NGINX'
server {
    listen 80;
    server_name _;

    root /var/www/facilitycare/current;
    index index.html;

    location / {
        try_files $uri $uri/ =404;
    }
}
NGINX

# Enable and start Nginx
nginx -t
systemctl enable nginx
systemctl restart nginx

EOF

  tags = {
    Name = "facilitycare-ec2"
  }
}

resource "aws_eip" "web" {
  domain = "vpc"

  tags = {
    Name = "facilitycare-eip"
  }
}

resource "aws_eip_association" "web" {
  instance_id   = aws_instance.web.id
  allocation_id = aws_eip.web.id
}