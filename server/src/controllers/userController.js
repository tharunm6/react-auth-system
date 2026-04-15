exports.getMe = async (req, res) => {
  // req.user is set by the protect middleware
  const { _id: id, name, email, isEmailVerified, createdAt } = req.user;
  res.json({ user: { id, name, email, isEmailVerified, createdAt } });
};
