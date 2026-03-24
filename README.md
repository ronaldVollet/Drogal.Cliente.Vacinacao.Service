# Comando para autenticar na aws
aws ecr get-login-password --region sa-east-1 | docker login --username AWS --password-stdin 179095145246.dkr.ecr.sa-east-1.amazonaws.com
 
# Para construir a imagem
docker build --platform linux/amd64 -t drg/drogal-chat-service:latest .

# GERAR TAG DA IMAGEM
docker tag drg/drogal-chat-service:latest 179095145246.dkr.ecr.sa-east-1.amazonaws.com/drg/drogal-chat-service:latest

# SUBIR IMAGEM PARA A PLATAFORMA
docker push 179095145246.dkr.ecr.sa-east-1.amazonaws.com/drg/drogal-chat-service:latest

# Para rodar o container (OPCIONAL)
docker create --name drogal-chat-service -p 3002:3002 drogal-chat-service

# Para salvar a imagem (OPCIONAL)
docker save --output drogal-chat-service.tar drogal-chat-service