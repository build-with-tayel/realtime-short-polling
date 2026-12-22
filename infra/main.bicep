targetScope = 'subscription'

@description('Lowercase, kebab-case name used as the base for every resource name.')
@minLength(2)
@maxLength(24)
param applicationName string

@description('Deployment environment represented by these resources.')
@allowed([
  'dev'
  'staging'
  'prod'
])
param environmentName string

@description('Azure region in which the resource group and its resources are deployed.')
param location string

@description('Short region identifier used to keep generated resource names readable.')
@minLength(2)
@maxLength(6)
param locationCode string

@description('Optional tags to add alongside the required workload tags.')
param additionalTags object = {}

var resourceNamePrefix = '${applicationName}-${environmentName}-${locationCode}'
var resourceGroupName = 'rg-${resourceNamePrefix}'
var requiredTags = {
  application: applicationName
  environment: environmentName
  managedBy: 'Bicep'
  workload: 'realtime-short-polling'
}
var tags = union(additionalTags, requiredTags)

// Resource group boundary for the complete short-polling staging environment.
resource stagingResourceGroup 'Microsoft.Resources/resourceGroups@2025-04-01' = {
  name: resourceGroupName
  location: location
  tags: tags
}

output resourceGroupName string = stagingResourceGroup.name
output resourceGroupId string = stagingResourceGroup.id
output resourceNamePrefix string = resourceNamePrefix
output location string = location
output tags object = tags
