1- Para poder utilizar la IA que analizara las solicitudes de credito de los clientes, se debe ejecutar el siguiente comando que instala el SDK:

npm install @google/generative-ai dotenv

2- Instalar express con npm

3- Para los endpoints de credito, es necesario poner un header con un nombre de rol valido (cliente, agente, analista), por ejemplo:
key=x-rol
value=cliente