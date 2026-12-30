pipeline {
    agent any

    options {
        timestamps()
        disableConcurrentBuilds()
        buildDiscarder(logRotator(numToKeepStr: '10'))
    }

    triggers {
        pollSCM('H/5 * * * *')
    }

    environment {
        IMAGE_REPO      = 'pyahlam/frontend'
        DOCKER_CREDS    = 'dockerhub-creds'
        DOCKER_BUILDKIT = '1'
    }

    stages {
        stage('Checkout') {
            steps {
                checkout scm
                script {
                    env.GIT_SHA = sh(
                        script: 'git rev-parse --short=12 HEAD',
                        returnStdout: true
                    ).trim()
                    env.IMAGE_TAG = "sha-${env.GIT_SHA}"
                }
                echo "Image tags: ${env.IMAGE_REPO}:latest and ${env.IMAGE_REPO}:${env.IMAGE_TAG}"
            }
        }

        stage('Install Dependencies') {
            steps {
                sh 'docker build --progress=plain --target deps -t frontend-ci-deps:${BUILD_NUMBER} .'
            }
        }

        stage('Build') {
            steps {
                sh 'docker build --progress=plain --target build -t frontend-ci-build:${BUILD_NUMBER} .'
            }
        }

        stage('Test') {
            steps {
                sh 'docker build --progress=plain --target test -t frontend-ci-test:${BUILD_NUMBER} .'
            }
        }

        stage('Docker Build') {
            steps {
                sh 'docker build --pull -t "$IMAGE_REPO:latest" -t "$IMAGE_REPO:$IMAGE_TAG" .'
            }
        }

        stage('Docker Login') {
            steps {
                withCredentials([usernamePassword(
                    credentialsId: "${DOCKER_CREDS}",
                    usernameVariable: 'DOCKERHUB_USERNAME',
                    passwordVariable: 'DOCKERHUB_TOKEN'
                )]) {
                    sh 'printf "%s" "$DOCKERHUB_TOKEN" | docker login -u "$DOCKERHUB_USERNAME" --password-stdin'
                }
            }
        }

        stage('Docker Push') {
            steps {
                sh '''
                    set -eu
                    docker push "$IMAGE_REPO:$IMAGE_TAG"
                    docker push "$IMAGE_REPO:latest"
                '''
            }
        }
    }

    post {
        success {
            echo "Published ${env.IMAGE_REPO}:latest and ${env.IMAGE_REPO}:${env.IMAGE_TAG}"
        }
        always {
            sh '''
                docker image rm -f "frontend-ci-deps:${BUILD_NUMBER}" "frontend-ci-build:${BUILD_NUMBER}" "frontend-ci-test:${BUILD_NUMBER}" >/dev/null 2>&1 || true
                docker logout >/dev/null 2>&1 || true
            '''
        }
    }
}
