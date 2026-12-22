using './main.bicep'

param applicationName = 'short-polling'
param environmentName = 'dev'
param location = 'eastus2'
param locationCode = 'eus2'
param additionalTags = {
  purpose: 'educational-demo'
}
