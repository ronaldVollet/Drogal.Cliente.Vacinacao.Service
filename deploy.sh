aws ecr get-login-password --region sa-east-1 | docker login --username AWS --password-stdin 179095145246.dkr.ecr.sa-east-1.amazonaws.com

docker build --platform linux/amd64 -t drg/drogal-chat-service:latest .

docker tag drg/drogal-chat-service:latest 179095145246.dkr.ecr.sa-east-1.amazonaws.com/drg/drogal-chat-service:latest

docker push 179095145246.dkr.ecr.sa-east-1.amazonaws.com/drg/drogal-chat-service:latest