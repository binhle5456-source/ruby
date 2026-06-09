terraform {
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
  }
}

provider "aws" {
  region                      = "us-east-1"
  access_key                  = "mock_key"
  secret_key                  = "mock_key"
  skip_credentials_validation = true
  skip_metadata_api_check     = true
  skip_requesting_account_id  = true

  endpoints {
    lambda = "http://localhost:4566"
    iam    = "http://localhost:4566"
    sqs    = "http://localhost:4566"
  }
}

# ── IAM Role for Lambda ────────────────────────────────────────────────────────
resource "aws_iam_role" "lambda_role" {
  name = "local_lambda_role"

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Action    = "sts:AssumeRole"
      Effect    = "Allow"
      Principal = { Service = "lambda.amazonaws.com" }
    }]
  })
}

resource "aws_iam_role_policy" "lambda_sqs_policy" {
  name = "lambda_sqs_policy"
  role = aws_iam_role.lambda_role.id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect   = "Allow"
        Action   = ["sqs:SendMessage", "sqs:GetQueueUrl", "sqs:GetQueueAttributes"]
        Resource = "*"
      },
      {
        Effect   = "Allow"
        Action   = ["logs:CreateLogGroup", "logs:CreateLogStream", "logs:PutLogEvents"]
        Resource = "*"
      }
    ]
  })
}

# ── Lambda zip ─────────────────────────────────────────────────────────────────
data "archive_file" "lambda_zip" {
  type        = "zip"
  source_file = "${path.module}/src/index.py"
  output_path = "${path.module}/src/lambda.zip"
}

# ── Lambda function ────────────────────────────────────────────────────────────
resource "aws_lambda_function" "return_decision_validator" {
  filename         = data.archive_file.lambda_zip.output_path
  function_name    = "return-decision-validator"
  role             = aws_iam_role.lambda_role.arn
  handler          = "index.handler"
  runtime          = "python3.12"
  source_code_hash = data.archive_file.lambda_zip.output_base64sha256
  timeout          = 30  # Lambda must complete within 30s (4s sleep + processing)

  environment {
    variables = {
      SQS_ENDPOINT_URL        = "http://localstack:4566"
      RESULT_QUEUE_NAME       = "return-decision-results"
      AWS_DEFAULT_REGION      = "us-east-1"
      AWS_ACCESS_KEY_ID       = "mock_key"
      AWS_SECRET_ACCESS_KEY   = "mock_key"
    }
  }
}

# ── SQS Queue: Ruby → Spring Boot (admin decision request) ────────────────────
resource "aws_sqs_queue" "return_decision_requests" {
  name                      = "return-decision-requests"
  visibility_timeout_seconds = 60
  message_retention_seconds  = 86400  # 1 day
}

# ── SQS Queue: Spring Boot → Ruby (final decision result) ─────────────────────
resource "aws_sqs_queue" "return_decision_results" {
  name                      = "return-decision-results"
  visibility_timeout_seconds = 60
  message_retention_seconds  = 86400  # 1 day
}

# ── Existing queue for inbound customer return requests (unchanged) ────────────
resource "aws_sqs_queue" "vehicle_return_requests" {
  name                      = "vehicle-return-requests"
  visibility_timeout_seconds = 60
  message_retention_seconds  = 86400
}

# ── Outputs ────────────────────────────────────────────────────────────────────
output "return_decision_requests_url" {
  value = aws_sqs_queue.return_decision_requests.url
}

output "return_decision_results_url" {
  value = aws_sqs_queue.return_decision_results.url
}

output "vehicle_return_requests_url" {
  value = aws_sqs_queue.vehicle_return_requests.url
}

output "lambda_function_name" {
  value = aws_lambda_function.return_decision_validator.function_name
}
