using './main.bicep'

param applicationName = 'short-polling'
param environmentName = 'staging'
param location = 'eastus2'
param locationCode = 'eus2'
param additionalTags = {
  purpose: 'educational-demo'
}
