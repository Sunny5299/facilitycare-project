import boto3

session = boto3.Session(profile_name="participant29")
s3 = session.resource("s3")

bucket = s3.Bucket("facilitycare-tfstate-participant29-fc")

bucket.object_versions.delete()

print("All object versions and delete markers removed.")
