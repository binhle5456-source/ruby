#clean up after use
terraform destroy -auto-approve
docker compose down
colima stop

# start gain 
cd ~/Desktop/study/local-lambda-project
colima start
docker compose up -d
terraform apply -auto-approve
docker exec -it localstack_main sh -c "awslocal lambda invoke --function-name my-local-lambda response.json && cat response.json"


# check queue via awslocal
http://localhost.localstack.cloud:4566/_localstack/swagger

awslocal sqs get-queue-attributes \
  --queue-url http://sqs.us-east-1.localhost.localstack.cloud:4566/000000000000/vehicle-return-requests \
  --attribute-names All

