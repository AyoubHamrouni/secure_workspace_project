from app.db.database import Base, engine
from app.db.models import User

# This will create all tables defined on Base subclasses
Base.metadata.create_all(bind=engine)
print("Tables created successfully")



