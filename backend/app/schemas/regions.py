from pydantic import BaseModel


class RegionOut(BaseModel):
    id: int
    name: str
    capital: str
